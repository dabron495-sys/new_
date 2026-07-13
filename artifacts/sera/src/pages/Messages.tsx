import { useState } from 'react';
import { useLocation } from 'wouter';
import { Shell } from '@/components/layout/Shell';
import { useListConversations, useGetConversationMessages, useSendMessage } from '@workspace/api-client-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare, Send, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';

export default function Messages() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [selectedConvo, setSelectedConvo] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const qc = useQueryClient();

  const { data: conversations, isLoading: loadingConvos } = useListConversations({ query: { enabled: isAuthenticated } } as any);
  const { data: messages, isLoading: loadingMsgs } = useGetConversationMessages(selectedConvo!, undefined, { query: { enabled: !!selectedConvo } } as any);
  const sendMutation = useSendMessage();

  if (!authLoading && !isAuthenticated) { setLocation('/login'); return null; }

  const selectedConvoData = (conversations as any[])?.find((c: any) => c.id === selectedConvo);

  const handleSend = () => {
    if (!message.trim() || !selectedConvoData) return;
    sendMutation.mutate({ data: { recipientId: selectedConvoData.otherUserId, content: message } }, {
      onSuccess: () => { setMessage(''); qc.invalidateQueries(); },
    });
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <Shell>
      <div className="container mx-auto px-0 md:px-4 py-0 md:py-8">
        <div className="flex h-[calc(100dvh-4rem)] md:h-[600px] md:rounded-xl overflow-hidden border bg-background">
          {/* Conversation List */}
          <div className={cn(
            "w-full md:w-72 border-r flex flex-col shrink-0",
            selectedConvo && "hidden md:flex"
          )}>
            <div className="p-4 border-b">
              <h2 className="font-semibold">Messages</h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              {loadingConvos ? (
                <div className="p-4 space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex gap-3"><Skeleton className="w-10 h-10 rounded-xl shrink-0" /><div className="flex-1 space-y-1.5"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-32" /></div></div>
                  ))}
                </div>
              ) : !(conversations as any[])?.length ? (
                <div className="flex flex-col items-center justify-center h-full text-center p-4">
                  <MessageSquare className="w-10 h-10 text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">No messages yet</p>
                </div>
              ) : (
                (conversations as any[]).map((c: any) => (
                  <button key={c.id} onClick={() => setSelectedConvo(c.id)}
                    className={cn("w-full flex gap-3 p-4 text-left hover:bg-accent transition-colors", selectedConvo === c.id && "bg-accent")}>
                    <Avatar className="w-10 h-10 shrink-0"><AvatarFallback>{c.otherUserName?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{c.otherUserName}</p>
                      {c.lastMessage && <p className="text-xs text-muted-foreground truncate">{c.lastMessage}</p>}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Message Thread */}
          <div className={cn("flex-1 flex flex-col", !selectedConvo && "hidden md:flex")}>
            {!selectedConvo ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <MessageSquare className="w-12 h-12 mb-3 opacity-30" />
                <p className="text-sm">Select a conversation</p>
              </div>
            ) : (
              <>
                <div className="p-4 border-b flex items-center gap-3">
                  <button onClick={() => setSelectedConvo(null)} className="md:hidden"><ArrowLeft className="w-5 h-5" /></button>
                  <Avatar className="w-8 h-8"><AvatarFallback>{selectedConvoData?.otherUserName?.[0]?.toUpperCase()}</AvatarFallback></Avatar>
                  <span className="font-semibold">{selectedConvoData?.otherUserName}</span>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {loadingMsgs ? (
                    <div className="space-y-3">
                      {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-8 w-48 rounded-2xl" style={{ marginLeft: i % 2 ? 'auto' : 0 }} />)}
                    </div>
                  ) : (
                    (messages as any[])?.map((m: any) => {
                      const isOwn = m.senderId === user?.id;
                      return (
                        <div key={m.id} className={cn("flex", isOwn ? "justify-end" : "justify-start")}>
                          <div className={cn("max-w-[70%] px-4 py-2 rounded-2xl text-sm",
                            isOwn ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted rounded-bl-sm")}>
                            {m.content}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
                <div className="p-4 border-t flex gap-2">
                  <Input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Type a message…"
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()} />
                  <Button size="icon" onClick={handleSend} disabled={sendMutation.isPending}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
