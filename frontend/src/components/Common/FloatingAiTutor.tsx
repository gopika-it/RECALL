import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, X } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import { ScreenType } from '../../types';
import { chatApi } from '../../services/chatApi';

interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

const contextLabel = (screen: ScreenType): string => {
  if (screen === 'home') return 'Home';
  if (['learning-library', 'knowledge-hub', 'resources', 'resource-detail', 'capture', 'upload-input'].includes(screen)) return 'My Learning Library';
  if (['practice', 'knowledge-cards', 'smart-quiz', 'quiz-session', 'quiz-result'].includes(screen)) return 'Practice';
  if (['revision', 'focused-revision', 'revision-session'].includes(screen)) return 'Revision';
  if (['my-profile', 'profile', 'memory-analysis', 'achievements', 'settings', 'learning-preferences'].includes(screen)) return 'My Profile';
  return 'RECALL';
};

export const FloatingAiTutor: React.FC = () => {
  const { currentScreen, selectedResourceId } = useLearning();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });
  const suppressClickRef = useRef(false);
  const [buttonPosition, setButtonPosition] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem(window.matchMedia('(max-width: 767px)').matches
        ? 'recall_ai_button_position_mobile'
        : 'recall_ai_button_position_desktop');
      return saved ? JSON.parse(saved) as { x: number; y: number } : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const clampAndReposition = () => {
      const size = 56;
      const margin = 8;
      const positionKey = window.matchMedia('(max-width: 767px)').matches
        ? 'recall_ai_button_position_mobile'
        : 'recall_ai_button_position_desktop';
      let savedPosition: { x: number; y: number } | null = null;
      try {
        const saved = localStorage.getItem(positionKey);
        if (saved) savedPosition = JSON.parse(saved) as { x: number; y: number };
      } catch {
        savedPosition = null;
      }
      setButtonPosition((current) => {
        const position = savedPosition || current;
        if (!position) {
          const isMobile = window.matchMedia('(max-width: 767px)').matches;
          return isMobile
            ? { x: window.innerWidth - size / 2, y: window.innerHeight - 78 - size / 2 }
            : { x: window.innerWidth - size / 2 - 24, y: window.innerHeight - 96 };
        }
        return {
          x: Math.max(margin - size / 2, Math.min(window.innerWidth - size / 2 - margin, position.x)),
          y: Math.max(margin, Math.min(window.innerHeight - size - margin, position.y)),
        };
      });
    };

    clampAndReposition();
    window.addEventListener('resize', clampAndReposition);
    window.addEventListener('orientationchange', clampAndReposition);
    return () => {
      window.removeEventListener('resize', clampAndReposition);
      window.removeEventListener('orientationchange', clampAndReposition);
    };
  }, []);

  const hidden: ScreenType[] = [
    'splash',
    'login',
    'signup',
    'forgot-password',
    'onboarding',
  ];

  useEffect(() => {
    if (!open) return;
    let active = true;
    const context = contextLabel(currentScreen);
    setMessages([]);
    setConversationId(null);
    void chatApi.list(
      ['resource-detail'].includes(currentScreen) ? selectedResourceId || undefined : undefined,
      context
    ).then(async (conversations) => {
      if (!active || !conversations.length) return;
      const conversation = await chatApi.get(conversations[0].id);
      if (!active) return;
      setConversationId(conversation.id);
      setMessages(conversation.messages.map((message) => ({
        id: message.id,
        role: message.role === 'user' ? 'user' : 'assistant',
        content: message.content,
      })));
    }).catch((requestError) => {
      if (active) setError(requestError instanceof Error ? requestError.message : 'Unable to load conversation.');
    });
    return () => { active = false; };
  }, [open, currentScreen, selectedResourceId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  if (hidden.includes(currentScreen)) return null;

  const send = async () => {
    const question = input.trim();
    if (!question || sending) return;
    setInput('');
    setSending(true);
    setError(null);
    const context = contextLabel(currentScreen);
    const materialId = currentScreen === 'resource-detail' ? selectedResourceId || undefined : undefined;
    const pendingId = `user-${Date.now()}`;
    setMessages((current) => [...current, { id: pendingId, role: 'user', content: question }]);
    try {
      const response = await chatApi.send({
        materialId,
        conversationId,
        question,
        context,
      });
      setConversationId(response.conversationId);
      setMessages((current) => [
        ...current,
        { id: response.message.id, role: 'assistant', content: response.message.content },
      ]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to send your message.');
    } finally {
      setSending(false);
    }
  };

  const startDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      originX: rect.left,
      originY: rect.top,
      moved: false,
    };
    suppressClickRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    const deltaX = event.clientX - dragRef.current.startX;
    const deltaY = event.clientY - dragRef.current.startY;
    if (Math.abs(deltaX) + Math.abs(deltaY) > 4) {
      dragRef.current.moved = true;
      suppressClickRef.current = true;
    }
    if (!dragRef.current.moved) return;
    const size = 56;
    const x = Math.max(-size / 2 + 8, Math.min(window.innerWidth - size / 2 - 8, dragRef.current.originX + deltaX));
    const y = Math.max(8, Math.min(window.innerHeight - size - 8, dragRef.current.originY + deltaY));
    setButtonPosition({ x, y });
  };

  const endDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (dragRef.current.moved) {
      const rect = event.currentTarget.getBoundingClientRect();
      const positionKey = window.matchMedia('(max-width: 767px)').matches
        ? 'recall_ai_button_position_mobile'
        : 'recall_ai_button_position_desktop';
      localStorage.setItem(positionKey, JSON.stringify({ x: rect.left, y: rect.top }));
    }
  };

  return (
    <>
      {open && (
        <div
          id="floating-ai-assistant-panel"
          className="fixed z-[60] left-2 right-2 bottom-[72px] h-[min(620px,calc(100dvh-88px))] max-h-[calc(100dvh-88px)] rounded-3xl bg-[#FAF8F5] border border-[#DDD5F1] shadow-[0_18px_60px_rgba(63,53,108,0.22)] overflow-hidden flex flex-col sm:left-auto sm:right-6 sm:bottom-24 sm:w-[390px] sm:h-[min(620px,calc(100dvh-112px))]"
        >
          <header className="px-4 py-3 border-b border-[#EEEAE3] bg-white/90 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-[#ECE7F9] text-[#6C5CE7] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#1E1F24]">RECALL Assistant</h2>
                <p className="text-[10px] text-[#717582]">{contextLabel(currentScreen)} context</p>
              </div>
            </div>
            <button
              id="floating-ai-assistant-close"
              onClick={() => setOpen(false)}
              aria-label="Close AI assistant"
              className="w-8 h-8 rounded-full border border-[#EAE6DF] bg-white text-[#717582] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </header>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 py-3 space-y-2">
            {messages.length === 0 && !sending && (
              <p className="text-xs text-[#717582] text-center py-8">
                Ask about {contextLabel(currentScreen).toLowerCase()}, a concept, or your learning plan.
              </p>
            )}
            {messages.map((message) => (
              <div
                key={message.id}
                className={`max-w-[88%] px-3 py-2 rounded-2xl text-xs leading-relaxed ${
                  message.role === 'user'
                    ? 'ml-auto bg-[#7C6EE6] text-white'
                    : 'mr-auto bg-white border border-[#EAE6DF] text-[#343746]'
                }`}
              >
                {message.content}
              </div>
            ))}
            {sending && (
              <div className="mr-auto px-3 py-2 rounded-2xl bg-white border border-[#EAE6DF] text-xs text-[#717582]">
                Thinking...
              </div>
            )}
            {error && <p role="alert" className="text-xs text-red-700 px-1">{error}</p>}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(event) => { event.preventDefault(); void send(); }}
            className="p-3 border-t border-[#EEEAE3] bg-white flex gap-2 shrink-0"
          >
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask RECALL..."
              aria-label="Message AI assistant"
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-[#EAE6DF] bg-[#FAF8F5] text-xs outline-none focus:ring-2 focus:ring-[#7C6EE6]/20"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="w-10 h-10 rounded-xl bg-[#7C6EE6] text-white flex items-center justify-center disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {!open && (
        <button
          id="floating-ai-tutor"
          aria-label="Open AI assistant"
          title="AI Assistant"
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onClick={() => {
            if (suppressClickRef.current) {
              suppressClickRef.current = false;
              return;
            }
            setOpen(true);
          }}
          style={buttonPosition ? { left: buttonPosition.x, top: buttonPosition.y } : undefined}
          className={`fixed z-50 w-14 h-14 rounded-full bg-[#7C6EE6] text-white border-4 border-white shadow-[0_8px_24px_rgba(124,110,230,0.38)] flex items-center justify-center transition-shadow duration-200 hover:bg-[#6C5CE7] active:scale-95 touch-none ${
            buttonPosition ? '' : 'bottom-[78px] right-4 sm:right-6'
          }`}
        >
          <Sparkles className="w-5 h-5" />
        </button>
      )}
    </>
  );
};
