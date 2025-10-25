import React, { useState, useEffect, useRef } from 'react';
import { AnalysisResponse, ChatMessage } from '../types';
import { askAiChat } from '../services/analysisService';
import { PaperAirplaneIcon, BrainIcon, UserIcon } from './icons';
import { MarkdownRenderer } from './MarkdownRenderer';

interface AiChatProps {
    analysisResult: AnalysisResponse;
}

const AiChat: React.FC<AiChatProps> = ({ analysisResult }) => {
    const initialMessage: ChatMessage = {
        role: 'model',
        content: `Hello! I'm the AI analyst who prepared this report for **${analysisResult.asset || 'this asset'}**. What would you like to discuss? You can ask me to clarify any points, explore scenarios, or explain technical terms.`,
        timestamp: Date.now()
    };

    const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(scrollToBottom, [messages]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isLoading || !input.trim()) return;

        const userMessage: ChatMessage = {
            role: 'user',
            content: input.trim(),
            timestamp: Date.now()
        };

        const newMessages = [...messages, userMessage];
        setMessages(newMessages);
        setInput('');
        setIsLoading(true);
        setError(null);

        try {
            const aiResponse = await askAiChat(newMessages, analysisResult);
            const modelMessage: ChatMessage = {
                role: 'model',
                content: aiResponse,
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, modelMessage]);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "Sorry, I encountered an error. Please try again.";
            const errorBotMessage: ChatMessage = {
                role: 'model',
                content: `I'm sorry, but I ran into a problem: ${errorMessage}`,
                timestamp: Date.now()
            };
            setMessages(prev => [...prev, errorBotMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    const MessageBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
        const isUser = message.role === 'user';
        return (
            <div className={`flex items-start gap-3 ${isUser ? 'justify-end' : ''}`}>
                {!isUser && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand-accent/10 border border-brand-accent/20 flex items-center justify-center">
                        <BrainIcon className="w-5 h-5 text-brand-accent" />
                    </div>
                )}
                <div className={`max-w-md p-3 rounded-2xl ${isUser ? 'bg-brand-accent text-white rounded-br-lg' : 'bg-slate-100 dark:bg-brand-bg-dark border border-brand-border rounded-bl-lg'}`}>
                    {typeof message.content === 'string' ? (
                        <div className="prose prose-sm max-w-none text-slate-700 dark:text-brand-text leading-relaxed">
                            <MarkdownRenderer text={message.content} />
                        </div>
                    ) : (
                        <p>Invalid message content</p>
                    )}
                </div>
                 {isUser && (
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-slate-200 dark:bg-brand-surface-light flex items-center justify-center">
                        <UserIcon className="w-5 h-5 text-slate-500 dark:text-brand-text-secondary" />
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="flex flex-col h-[65vh]">
            <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-6">
                {messages.map((msg) => (
                    <MessageBubble key={msg.timestamp} message={msg} />
                ))}
                {isLoading && (
                    <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-brand-accent/10 border border-brand-accent/20 flex items-center justify-center">
                            <BrainIcon className="w-5 h-5 text-brand-accent" />
                        </div>
                        <div className="max-w-md p-3 rounded-2xl bg-slate-100 dark:bg-brand-bg-dark border border-brand-border rounded-bl-lg flex items-center gap-2">
                             <div className="w-2 h-2 bg-brand-accent rounded-full animate-bounce" style={{animationDelay: '0s'}}></div>
                             <div className="w-2 h-2 bg-brand-accent rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                             <div className="w-2 h-2 bg-brand-accent rounded-full animate-bounce" style={{animationDelay: '0.4s'}}></div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="p-4 border-t border-brand-border">
                <form onSubmit={handleSend} className="relative">
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask a follow-up question..."
                        disabled={isLoading}
                        className="w-full bg-brand-bg-dark border border-brand-border-light rounded-lg pl-4 pr-12 py-3 text-brand-text placeholder-brand-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-accent transition-all disabled:opacity-50"
                    />
                    <button type="submit" disabled={isLoading || !input.trim()} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg bg-brand-accent text-white hover:bg-sky-500 disabled:bg-brand-surface-light disabled:text-brand-text-secondary transition-colors">
                        <PaperAirplaneIcon className="w-5 h-5" />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AiChat;
