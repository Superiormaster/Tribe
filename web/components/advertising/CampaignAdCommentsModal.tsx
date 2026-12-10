"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Heart,
  LoaderCircle,
  MessageCircle,
  MoreHorizontal,
  Send,
  Trash2,
  X,
  Pencil,
} from "lucide-react";
import toast from "react-hot-toast";

import { apiRequest } from "@/utils/api";
import { formatCount } from "@/utils/formatCount";
import { connectCampaignAdCommentsSocket } from "@/lib/campaign-ad-comment-socket";

type CampaignAdUser = {
    id: number;
    username?: string;
    avatar?: string | null;
};

export type CampaignAdComment = {
    id: number;
    campaign_id: number;
    text: string;
    user: CampaignAdUser;
    parent: number | null;
    parent_id?: number | null;
    root_parent_id?: number | null;
    reply_to_user?: CampaignAdUser | null;
    likes_count: number;
    is_liked: boolean;
    is_deleted?: boolean;
    created_at?: string;
    replies?: CampaignAdComment[];
};

type CampaignAdCommentsModalProps = {
    campaignId: number;
    user?: CampaignAdUser | null;
    onClose: () => void;
    onCommentsCountChange?: (count: number) => void;
};

function getParentId(comment: CampaignAdComment) {
    return comment.parent ?? comment.parent_id ?? null;
}

function getErrorMessage(error: unknown, fallback: string) {
    if (
        error &&
        typeof error === "object" &&
        "message" in error &&
        typeof error.message === "string"
    ) {
        return error.message;
    }
    
    return fallback;
}

function formatDate(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000)
  );

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);

  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d`;

  const weeks = Math.floor(days / 7);

  if (weeks < 5) return `${weeks}w`;

  const months = Math.floor(days / 30);

  if (months < 12) return `${months}mo`;

  return `${Math.floor(days / 365)}y`;
}

export default function CampaignAdCommentsModal({
    campaignId,
    user,
    onClose,
    onCommentsCountChange,
}: CampaignAdCommentsModalProps) {
  const [comments, setComments] = useState<CampaignAdComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [text, setText] = useState("");
  const [replyTarget, setReplyTarget] =
  useState<CampaignAdComment | null>(null);
  const [editingComment, setEditingComment] =
  useState<CampaignAdComment | null>(null);
  const [menuCommentId, setMenuCommentId] =
  useState<number | null>(null);
  const [busyCommentIds, setBusyCommentIds] =
  useState<number[]>([]);
  
  const socketRef = useRef<WebSocket | null>(null);
  const mountedRef = useRef(false);
  const commentsRef = useRef<CampaignAdComment[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('campaign-ad-comments-change', {
        detail: { open: true },
      })
    );

    return () => {
      window.dispatchEvent(
        new CustomEvent('campaign-ad-comments-change', {
          detail: { open: false },
        })
      );
    };
  }, []);
  
  const basePath = `api/advertising/campaign-ad-interactions/${campaignId}`;
  
  const setCommentState = useCallback(
  (
    updater:
    | CampaignAdComment[]
    | ((
        previous: CampaignAdComment[]
    ) => CampaignAdComment[])
  ) => {
    setComments((previous) => {
      const next =
        typeof updater === "function"
        ? updater(previous)
        : updater;
      
          commentsRef.current = next;
          return next;
    });
  },
  []
  );
  
  const countComments = useCallback(
    (items: CampaignAdComment[]) => {
      return items.reduce((total, comment) => {
        return total + 1 + (comment.replies?.length ?? 0);
      }, 0);
    },
    []
  );
  
  const notifyCount = useCallback(
    (items: CampaignAdComment[]) => {
      onCommentsCountChange?.(countComments(items));
    },
    [countComments, onCommentsCountChange]
  );
  
  const upsertComment = useCallback(
    (incoming: CampaignAdComment) => {
      setCommentState((previous) => {
        const parentId = getParentId(incoming);
      
        if (parentId) {
          let foundParent = false;
    
          const next = previous.map((parent) => {
            if (parent.id !== parentId) return parent;
    
            foundParent = true;
    
            const replies = parent.replies ?? [];
            const exists = replies.some(
              (reply) => reply.id === incoming.id
            );
    
            return {
              ...parent,
              replies: exists
                ? replies.map((reply) =>
                    reply.id === incoming.id
                      ? { ...reply, ...incoming }
                      : reply
                  )
                : [...replies, incoming],
            };
          });
    
          return foundParent ? next : previous;
        }
      
        const exists = previous.some(
          (comment) => comment.id === incoming.id
        );
    
        return exists
          ? previous.map((comment) =>
              comment.id === incoming.id
                ? { ...comment, ...incoming }
                : comment
            )
          : [incoming, ...previous];
        });
      },
    [setCommentState]
  );
  
  const applyDeletedComment = useCallback(
    (commentId: number) => {
      setCommentState((previous) => {
        return previous
          .map((comment) => ({
            ...comment,
            replies: (comment.replies ?? []).filter(
            (reply) => reply.id !== commentId
            ),
          }))
          .filter((comment) => comment.id !== commentId);
        });
      },
    [setCommentState]
  );
  
  const loadComments = useCallback(async () => {
    setLoading(true);
    
    try {
      const result = await apiRequest(
        `${basePath}/comments/`,
        { method: "GET" }
      );
    
      if (!mountedRef.current) return;
    
      const items = Array.isArray(result.comments)
        ? result.comments
        : Array.isArray(result)
          ? result
          : [];
    
      setCommentState(items);
      notifyCount(items);
    } catch (error) {
      console.error("Unable to load campaign comments", error);
      toast.error("Unable to load advertisement comments");
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [basePath, notifyCount, setCommentState]);
  
  useEffect(() => {
    mountedRef.current = true;
    
    void loadComments();
    
    let disposed = false;
    
    void connectCampaignAdCommentsSocket(campaignId).then(
      (socket) => {
        if (disposed) {
          socket?.close();
          return;
        }
    
        if (!socket) return;
    
        socketRef.current = socket;
    
        socket.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
    
            if (
              message.campaign_id !== undefined &&
              Number(message.campaign_id) !== campaignId
            ) {
              return;
            }
    
            if (message.type === "new_comment" && message.comment) {
              upsertComment(message.comment);
            }
    
            if (
              message.type === "comment_updated" &&
              message.comment
            ) {
              upsertComment(message.comment);
            }
    
            if (
              message.type === "comment_deleted" &&
              message.comment_id
            ) {
              applyDeletedComment(Number(message.comment_id));
            }
    
            if (
              typeof message.comments_count === "number"
            ) {
              onCommentsCountChange?.(
                message.comments_count
              );
            } else {
              notifyCount(commentsRef.current);
            }
          } catch (error) {
            console.error(
              "Invalid campaign comment socket message",
              error
            );
          }
        };
    
        socket.onclose = () => {
          if (socketRef.current === socket) {
            socketRef.current = null;
          }
        };
      }
    );
    
    return () => {
      disposed = true;
      mountedRef.current = false;
      socketRef.current?.close();
      socketRef.current = null;
    };
  
  }, [
    campaignId,
    loadComments,
    upsertComment,
    applyDeletedComment,
    notifyCount,
    onCommentsCountChange,
  ]);
  
  const resetComposer = () => {
    setText("");
    setReplyTarget(null);
    setEditingComment(null);
  };
  
  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    
    const trimmed = text.trim();
    
    if (!trimmed || sending) return;
    
    if (trimmed.length > 5000) {
      toast.error("Comment cannot exceed 5,000 characters");
      return;
    }
    
    setSending(true);
    
    try {
      if (editingComment) {
        const result = await apiRequest(
          `${basePath}/comments/${editingComment.id}/`,
          {
            method: "PATCH",
            data: { text: trimmed },
          }
        );
    
        if (result.comment) {
          upsertComment(result.comment);
        } else {
          await loadComments();
        }
    
        toast.success("Comment updated");
      } else {
        const result = await apiRequest(
          `${basePath}/comment/`,
          {
            method: "POST",
            data: {
              text: trimmed,
              parent: replyTarget?.id ?? null,
            },
          }
        );
    
        if (result.comment) {
          upsertComment(result.comment);
        } else {
          await loadComments();
        }
    
        if (typeof result.comments_count === "number") {
          onCommentsCountChange?.(result.comments_count);
        } else {
          notifyCount(commentsRef.current);
        }
      }
    
      resetComposer();
    } catch (error) {
      console.error("Campaign comment submission failed", error);
      toast.error(
        getErrorMessage(error, "Unable to save comment")
      );
    } finally {
      setSending(false);
    }
  };
  
  const handleLike = async (comment: CampaignAdComment) => {
    if (busyCommentIds.includes(comment.id)) return;
    
    setBusyCommentIds((previous) => [
      ...previous,
      comment.id,
    ]);
    
    try {
      const result = await apiRequest(
        `${basePath}/comments/${comment.id}/like/`,
        { method: "POST" }
      );
    
      setCommentState((previous) =>
        previous.map((parent) => {
          if (parent.id === comment.id) {
            return {
              ...parent,
              is_liked: !!result.is_liked,
              likes_count:
                typeof result.likes_count === "number"
                  ? result.likes_count
                  : parent.likes_count,
            };
          }
    
          return {
            ...parent,
            replies: (parent.replies ?? []).map((reply) =>
              reply.id === comment.id
                ? {
                    ...reply,
                    is_liked: !!result.is_liked,
                    likes_count:
                      typeof result.likes_count === "number"
                        ? result.likes_count
                        : reply.likes_count,
                  }
                : reply
            ),
          };
        })
      );
    } catch (error) {
      console.error("Campaign comment like failed", error);
      toast.error("Unable to like comment");
    } finally {
      setBusyCommentIds((previous) =>
        previous.filter((id) => id !== comment.id)
      );
    }
  };
  
  const handleDelete = async (
    comment: CampaignAdComment
  ) => {
    const confirmed = window.confirm(
      "Delete this comment?"
    );
    
    if (!confirmed) return;
    
    try {
      const result = await apiRequest(
        `${basePath}/comments/${comment.id}/`,
        { method: "DELETE" }
      );
    
      applyDeletedComment(comment.id);
    
      if (typeof result.comments_count === "number") {
        onCommentsCountChange?.(result.comments_count);
      } else {
        notifyCount(commentsRef.current);
      }
    
      if (editingComment?.id === comment.id) {
        resetComposer();
      }
    
      toast.success("Comment deleted");
    } catch (error) {
      console.error("Campaign comment deletion failed", error);
      toast.error("Unable to delete comment");
    }
  };
  
  const startReply = (comment: CampaignAdComment) => {
    setReplyTarget(comment);
    setEditingComment(null);
    setText("");
    setMenuCommentId(null);
    textareaRef.current?.focus();
  };
  
  const startEdit = (comment: CampaignAdComment) => {
    setEditingComment(comment);
    setReplyTarget(null);
    setText(comment.text);
    setMenuCommentId(null);
    textareaRef.current?.focus();
  };
  
  const renderComment = (
    comment: CampaignAdComment,
    isReply = false
  ) => {
    const isOwner =
      user?.id !== undefined &&
      Number(user.id) === Number(comment.user?.id);
  
    const avatar = comment.user?.avatar;
    const username = comment.user?.username || "User";
  
    return (
      <div
        key={comment.id}
        className={`flex gap-2 ${isReply ? "mt-3 ml-6" : "mt-4"}`}
      >
        <div className="shrink-0">
          {avatar ? (
            <img
              src={avatar}
              alt=""
              className={`rounded-full object-cover ${
                isReply ? "h-7 w-7" : "h-8 w-8"
              }`}
            />
          ) : (
            <div
              className={`flex items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200 ${
                isReply ? "h-7 w-7 text-xs" : "h-8 w-8 text-sm"
              }`}
            >
              {username.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
  
        <div className="min-w-0 flex-1">
  
          <div className="flex justify-between items-center">
            {/* USERNAME */}
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
              {username}
            </p>
    
            {/* REPLY TARGET */}
            {comment.reply_to_user && (
              <p className="mb-1 text-xs text-blue-500">
                Replying to @{comment.reply_to_user.username}
              </p>
            )}
  
            {/* OPTIONS */}
            {isOwner && (
              <div className="relative">
  
                <button
                  type="button"
                  aria-label="Comment options"
                  onClick={() =>
                    setMenuCommentId((current) =>
                      current === comment.id
                        ? null
                        : comment.id
                    )
                  }
                  className="rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </button>
  
                {menuCommentId === comment.id && (
                  <div className="absolute right-0 top-full z-30 mt-1 w-32 rounded-lg border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
  
                    <button
                      type="button"
                      onClick={() => startEdit(comment)}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Edit
                    </button>
  
                    <button
                      type="button"
                      onClick={() => {
                        setMenuCommentId(null);
                        void handleDelete(comment);
                      }}
                      className="w-full px-3 py-2 text-left text-xs text-red-500 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      Delete
                    </button>
  
                  </div>
                )}
  
              </div>
            )}
          </div>
  
          {/* COMMENT TEXT */}
          <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-gray-600 dark:text-gray-300">
            {comment.text}
          </p>
  
          {/* ACTIONS */}
          <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-gray-500">
  
            {/* LIKE */}
            <button
              type="button"
              disabled={busyCommentIds.includes(comment.id)}
              onClick={() => void handleLike(comment)}
              className={`inline-flex items-center gap-1 font-medium transition ${
                comment.is_liked
                  ? "text-blue-600"
                  : "hover:text-blue-600"
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  comment.is_liked ? "fill-current" : ""
                }`}
              />
  
              {comment.likes_count > 0 && (
                <span>{formatCount(comment.likes_count)}</span>
              )}
            </button>
  
            {/* REPLY */}
            {!isReply && (
              <button
                type="button"
                onClick={() => startReply(comment)}
                className="font-medium hover:text-green-600"
              >
                Reply
              </button>
            )}
  
            {/* TIME */}
            {comment.created_at && (
              <span>
                {formatDate(comment.created_at)}
              </span>
            )}
  
          </div>
  
          {/* REPLIES */}
          {(comment.replies ?? []).map((reply) =>
            renderComment(reply, true)
          )}
  
        </div>
      </div>
    );
  };
  
  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-gray-900 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Advertisement comments"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl dark:bg-gray-900 sm:rounded-2xl">
        <header className="flex items-center justify-between border-b px-4 py-4 dark:border-gray-800">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100">
              Comments
            </h2>
            <p className="text-xs text-gray-500">
              Conversation about this advertisement
            </p>
          </div>
    
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comments"
            className="rounded-full p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X className="h-5 w-5" />
          </button>
        </header>
    
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
          {loading ? (
            <div className="flex justify-center py-12">
              <LoaderCircle className="h-6 w-6 animate-spin text-indigo-600" />
            </div>
          ) : comments.length === 0 ? (
            <div className="py-12 text-center">
              <MessageCircle className="mx-auto h-9 w-9 text-gray-400" />
              <p className="mt-3 font-medium text-gray-800 dark:text-gray-200">
                No comments yet
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Start the conversation.
              </p>
            </div>
          ) : (
            comments.map((comment) =>
              renderComment(comment)
            )
          )}
        </div>
    
        <form
          onSubmit={handleSubmit}
          className="border-t bg-white p-3 dark:border-gray-800 dark:bg-gray-900"
        >
          {(replyTarget || editingComment) && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
              <span>
                {editingComment
                  ? "Editing your comment"
                  : `Replying to @${replyTarget?.user?.username || "user"}`}
              </span>
    
              <button
                type="button"
                onClick={resetComposer}
                aria-label="Cancel reply or edit"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
    
          <div className="flex items-end gap-2">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt=""
                className="h-9 w-9 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200">
                {(user?.username || "U").slice(0, 1).toUpperCase()}
              </div>
            )}
    
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={
                editingComment
                  ? "Edit your comment..."
                  : replyTarget
                    ? "Write a reply..."
                    : "Write a comment..."
              }
              rows={1}
              maxLength={5000}
              className="max-h-32 min-h-10 flex-1 resize-y rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
    
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label={
                editingComment ? "Save comment" : "Send comment"
              }
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white disabled:opacity-50"
            >
              {sending ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  
  );
}