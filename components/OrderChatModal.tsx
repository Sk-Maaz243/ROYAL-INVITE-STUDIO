import React, { useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  doc,
  type Timestamp,
} from 'firebase/firestore';
import {
  ImagePlus,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { SecureScreenshotImg } from './SecureScreenshotImg';

export interface OrderChatMessageDoc {
  id: string;
  orderId: string;
  senderUid: string;
  senderRole: 'customer' | 'owner';
  senderName: string;
  text: string;
  imageUrl?: string;
  imageName?: string;
  createdAt?: Timestamp | null;
}

interface OrderChatModalProps {
  orderId: string;
  orderNumber?: string;
  receipt: string;
  title: string;
  designLabel: string;
  status: string;
  senderRole: 'customer' | 'owner';
  customerUid?: string;
  bearerToken?: string;
  inline?: boolean;
  onClose: () => void;
}

function formatTime(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Sending...';
  return ts.toDate().toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });
}

export const OrderChatModal: React.FC<OrderChatModalProps> = ({
  orderId,
  orderNumber,
  receipt,
  title,
  designLabel,
  status,
  senderRole,
  customerUid,
  bearerToken,
  inline = false,
  onClose,
}) => {
  const { user, getToken } = useAuth();
  const [messages, setMessages] = useState<OrderChatMessageDoc[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState('');
  const [activeToken, setActiveToken] = useState(bearerToken || '');
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (bearerToken) {
      setActiveToken(bearerToken);
      return;
    }
    let cancelled = false;
    getToken().then((t) => {
      if (!cancelled && t) setActiveToken(t);
    });
    return () => {
      cancelled = true;
    };
  }, [bearerToken, getToken]);

  useEffect(() => {
    if (!orderId) return;
    setLoading(true);
    setErrorMsg('');
    const q = query(
      collection(db, 'orders', orderId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(100),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<OrderChatMessageDoc, 'id'>),
        }));
        setMessages(list);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setErrorMsg(
          'Chat is available once the order is synced with your verified account.',
        );
        try {
          handleFirestoreError(
            err,
            OperationType.LIST,
            `orders/${orderId}/messages`,
          );
        } catch {
          // logged structurally
        }
      },
    );
    return () => unsub();
  }, [orderId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const clearPendingFile = () => {
    setPendingFile(null);
    setPendingPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleImagePick = (file: File | undefined) => {
    if (!file) return;
    const allowedMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const hasValidExt = /\.(jpe?g|png|webp)$/i.test(file.name);
    if (!allowedMime.includes(file.type.toLowerCase()) && !hasValidExt) {
      setErrorMsg('Only JPG, JPEG, PNG, or WebP images are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('Chat image must be under 5 MB.');
      return;
    }
    setErrorMsg('');
    setPendingFile(file);
    const reader = new FileReader();
    reader.onload = () => setPendingPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const sendMessageContent = async (rawText: string, fileToUpload: File | null) => {
    if (!user) {
      setErrorMsg('Please sign in first to send messages.');
      return;
    }
    const trimmed = rawText.trim().slice(0, 1000);
    if (!trimmed && !fileToUpload) return;
    if (sending) return;

    setSending(true);
    setErrorMsg('');
    try {
      let imageUrl = '';
      let imageName = '';
      if (fileToUpload) {
        const tok = bearerToken || (await getToken());
        if (!tok) {
          throw new Error('Please sign in again before uploading an image.');
        }
        setActiveToken(tok);
        const dataUrl = await fileToDataUrl(fileToUpload);
        const upRes = await fetch('/api/uploads/chat-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tok}`,
          },
          body: JSON.stringify({
            dataUrl,
            fileName: fileToUpload.name,
            orderId,
          }),
        });
        const upJson = (await upRes.json()) as {
          url?: string;
          originalName?: string;
          error?: string;
        };
        if (!upRes.ok || !upJson.url) {
          throw new Error(upJson.error || 'Could not upload image.');
        }
        imageUrl = upJson.url;
        imageName = (upJson.originalName || fileToUpload.name).slice(0, 140);
      }

      const cleanText = trimmed || 'Shared an image';
      const senderName = (
        senderRole === 'owner'
          ? 'SK'
          : user.displayName || user.email?.split('@')[0] || 'Customer'
      ).slice(0, 80);

      const payload: Record<string, unknown> = {
        orderId,
        senderUid: user.uid,
        senderRole,
        senderName,
        text: cleanText,
        createdAt: serverTimestamp(),
      };
      if (imageUrl) {
        payload.imageUrl = imageUrl.slice(0, 300);
        payload.imageName = imageName;
      }

      const docRef = await addDoc(
        collection(db, 'orders', orderId, 'messages'),
        payload,
      );

      // Push persistent notification to customer inbox when SK replies
      if (senderRole === 'owner' && customerUid) {
        try {
          await setDoc(
            doc(db, 'users', customerUid, 'notifications', `msg_${docRef.id}`),
            {
              orderId,
              ownerUid: customerUid,
              type: 'message_from_sk',
              title: `New Message from SK${orderNumber ? ` (${orderNumber})` : ''}`,
              message: (
                imageUrl && !trimmed
                  ? 'SK sent you an image in your order chat.'
                  : cleanText
              ).slice(0, 260),
              read: false,
              createdAt: serverTimestamp(),
            },
          );
        } catch {
          // Do not block chat send if notification write fails
        }
      }

      setDraft('');
      clearPendingFile();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Message could not be sent. Please try again.',
      );
      try {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `orders/${orderId}/messages`,
        );
      } catch {
        // logged structurally
      }
    } finally {
      setSending(false);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessageContent(draft, pendingFile);
  };

  const handleFastDeliveryRequest = () => {
    const fastMsg =
      'Hi SK, please arrange fast delivery for my invitation link. I have completed ₹499 payment and uploaded my proof.';
    void sendMessageContent(fastMsg, null);
  };

  const quickReplies =
    senderRole === 'owner'
      ? [
          'Assalam o Alaikum! Your order is under review.',
          'Payment received! Generating your live link shortly.',
          'Please share your clear UTR / screenshot so we can confirm.',
        ]
      : [
          'Hi SK, I completed ₹499 payment and uploaded my screenshot.',
          'Please check my order and share my live invitation link.',
          'Can I update my event timing or venue details?',
        ];

  const chatCard = (
    <div
      className={
        inline
          ? 'w-full flex flex-col rounded-xl border border-[#e0b861]/35 bg-[#101c18] overflow-hidden text-[#f6f0e3]'
          : 'w-full max-w-lg max-h-[88dvh] flex flex-col rounded-2xl border border-[#e0b861]/35 bg-[#12201c] shadow-2xl overflow-hidden text-[#f6f0e3]'
      }
    >
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-r from-[#1d4a3a] via-[#225744] to-[#17392e] border-b border-[#e0b861]/25 flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#f5d88b]">
              <MessageSquare className="w-3.5 h-3.5" />
              {senderRole === 'owner' ? 'Customer Chat' : 'Chat with SK'}
            </span>
            {orderNumber && (
              <span className="px-2 py-0.5 rounded bg-[#0d1714]/70 border border-[#e0b861]/35 text-[10px] font-mono font-bold text-[#f5d88b]">
                {orderNumber}
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-black/30 text-[10px] uppercase font-semibold text-[#dbe6df]">
              {status}
            </span>
          </div>
          {!inline && (
            <>
              <h3 className="mt-1 font-display text-lg font-semibold truncate text-[#f6f0e3]">
                {title}
              </h3>
              <p className="text-[11px] text-[#dbe6df] truncate">
                {designLabel} · Ref: <span className="font-mono">{receipt}</span>
              </p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={inline ? 'Hide chat' : 'Close order chat'}
          className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Security Strip — strict customer privacy */}
      <div className="px-4 py-1.5 bg-[#0e1a16] border-b border-[#e0b861]/15 flex items-center justify-between gap-2 text-[10px] text-[#9fb0a7] shrink-0 flex-wrap">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3 h-3 text-[#59d395] shrink-0" />
          <span>Private order chat — only you and SK can read these messages.</span>
        </span>
        {senderRole === 'customer' && status !== 'paid' && (
          <button
            type="button"
            disabled={sending}
            onClick={handleFastDeliveryRequest}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#e0b861]/20 hover:bg-[#e0b861]/30 border border-[#e0b861]/50 text-[#f5d88b] text-[10px] font-bold cursor-pointer disabled:opacity-50"
          >
            <Zap className="w-3 h-3" />
            Request Fast Delivery for Link
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        className={`flex-1 overflow-y-auto px-4 py-3.5 space-y-3 ${
          inline ? 'max-h-[320px] min-h-[180px]' : 'min-h-[240px]'
        }`}
      >
        {loading ? (
          <div className="flex items-center justify-center py-10 text-xs text-[#c2baa8] gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#e0b861]" />
            Loading conversation...
          </div>
        ) : messages.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[#f5d88b]">
              Start your order conversation
            </p>
            <p className="text-xs text-[#c2baa8] max-w-xs mx-auto">
              Ask SK about payment verification, photo/song edits, event timing, or request fast delivery for your link.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderRole === senderRole;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[10px] text-[#9fb0a7] mb-0.5 px-1">
                  {m.senderRole === 'owner' ? (
                    <span className="font-script text-base text-[#e0b861] leading-none">
                      SK
                    </span>
                  ) : (
                    m.senderName
                  )}{' '}
                  · {formatTime(m.createdAt)}
                </span>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words space-y-2 ${
                    mine
                      ? 'bg-gradient-to-br from-[#287256] to-[#1d5440] text-[#f6f0e3] rounded-br-sm border border-[#e0b861]/30'
                      : 'bg-[#1a2c26] text-[#f6f0e3] rounded-bl-sm border border-[#e0b861]/20'
                  }`}
                >
                  {m.imageUrl && (
                    <SecureScreenshotImg
                      src={m.imageUrl}
                      bearerToken={activeToken}
                      alt={m.imageName || 'Chat attachment'}
                      className="max-w-[220px] max-h-48 w-auto rounded-lg object-cover border border-[#e0b861]/30"
                    />
                  )}
                  {m.text && <p>{m.text}</p>}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Replies */}
      <div className="px-4 py-2 border-t border-[#e0b861]/15 bg-[#0f1c18] flex items-center gap-1.5 overflow-x-auto shrink-0">
        {quickReplies.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => setDraft(q)}
            className="px-2.5 py-1 rounded-full border border-[#e0b861]/25 bg-[#182924] hover:border-[#e0b861]/55 text-[10px] text-[#dbe6df] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Staged Image Preview */}
      {pendingPreview && (
        <div className="px-4 py-2 bg-[#0d1714] border-t border-[#e0b861]/15 flex items-center gap-2.5 shrink-0">
          <img
            src={pendingPreview}
            alt="Attachment preview"
            className="w-10 h-10 rounded-lg object-cover border border-[#e0b861]/40 shrink-0"
          />
          <span className="text-[11px] text-[#dbe6df] truncate flex-1">
            {pendingFile?.name || 'Image ready to send'}
          </span>
          <button
            type="button"
            onClick={clearPendingFile}
            aria-label="Remove image attachment"
            className="p-1 rounded-full hover:bg-white/10 text-[#f2859b] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <p className="px-4 py-1.5 text-[11px] font-medium text-[#f2859b] bg-[#2a151b] border-t border-[#c24d66]/30 shrink-0">
          {errorMsg}
        </p>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSend}
        className="p-3 bg-[#0d1714] border-t border-[#e0b861]/25 flex items-center gap-2 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handleImagePick(e.target.files?.[0])}
        />
        <button
          type="button"
          disabled={sending}
          onClick={() => fileInputRef.current?.click()}
          title="Attach image (JPG, PNG, WebP max 5 MB)"
          aria-label="Attach image"
          className="p-2.5 rounded-xl border border-[#e0b861]/28 bg-[#14231e] hover:border-[#e0b861]/60 text-[#e0b861] disabled:opacity-45 cursor-pointer shrink-0"
        >
          <ImagePlus className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={draft}
          maxLength={1000}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            senderRole === 'owner'
              ? 'Reply to customer...'
              : 'Message SK about your order...'
          }
          className="flex-1 rounded-xl border border-[#e0b861]/28 bg-[#14231e] px-3.5 py-2.5 text-xs text-[#f6f0e3] placeholder:text-[#7a8a82] focus:outline-none focus:border-[#e0b861]"
        />
        <button
          type="submit"
          disabled={sending || (!draft.trim() && !pendingFile)}
          aria-label="Send message"
          className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-[#287256] to-[#1e5742] hover:from-[#308464] hover:to-[#24684f] border border-[#e0b861]/45 text-[#f6f0e3] inline-flex items-center gap-1.5 text-xs font-semibold disabled:opacity-45 cursor-pointer shrink-0"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );

  if (inline) return chatCard;

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm">
      {chatCard}
    </div>
  );
};
