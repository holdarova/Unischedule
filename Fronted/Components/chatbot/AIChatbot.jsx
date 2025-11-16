import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { MessageCircle, X, Send, Sparkles, Loader2, Key } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

// FREE Google Gemini API Configuration
const GEMINI_API_KEY = ''; // ADD YOUR FREE API KEY HERE
// Get free key at: https://makersuite.google.com/app/apikey

export default function AIChatbot({ allCourses }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hi! I'm your course advisor AI powered by Google Gemini. Ask me anything about courses, prerequisites, skills needed, or when to take specific courses!"
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [apiKey, setApiKey] = useState(GEMINI_API_KEY);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const callGeminiAPI = async (prompt) => {
    // Check if API key is set
    const key = apiKey || GEMINI_API_KEY;

    if (!key) {
      return "⚠️ No API key configured!\n\nTo enable AI responses:\n1. Get a FREE API key at: https://makersuite.google.com/app/apikey\n2. Click the key icon 🔑 in the chat header\n3. Paste your API key\n\nNo credit card required!";
    }

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${key}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{
              parts: [{ text: prompt }]
            }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1024,
            }
          })
        }
      );

      if (!response.ok) {
        if (response.status === 400) {
          return "❌ Invalid API key. Please check your key and try again.\n\nGet a free key at: https://makersuite.google.com/app/apikey";
        }
        throw new Error(`API Error: ${response.status}`);
      }

      const data = await response.json();
      return data.candidates[0].content.parts[0].text;
    } catch (error) {
      console.error('Gemini API Error:', error);
      return "❌ Error connecting to AI. Please check your internet connection and API key.";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const courseList = allCourses.map(c =>
        `${c.code} - ${c.name} (${c.department}, ${c.credits} credits, ${c.instructor})`
      ).join('\n');

      const prompt = `You are a university course advisor AI. Answer the student's question based on the available courses.

Available Courses:
${courseList}

Student Question: ${userMessage}

Provide helpful, specific advice about:
- Prerequisites (suggest logical prerequisites even if not explicitly listed)
- Required skills and knowledge
- Best semester/year to take the course
- Course difficulty and workload
- Career relevance
- Related courses that complement it

Keep your response concise (2-3 paragraphs) and actionable.`;

      const response = await callGeminiAPI(prompt);
      setMessages(prev => [...prev, { role: "assistant", content: response }]);
    } catch (error) {
      console.error("Error:", error);
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "Sorry, I encountered an error. Please try again."
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveApiKey = () => {
    setShowApiKeyInput(false);
    setMessages(prev => [...prev, {
      role: "assistant",
      content: "✅ API key saved! I'm now powered by Google Gemini. Ask me anything about courses!"
    }]);
  };

  return (
    <>
      {!isOpen && (
        <motion.button
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full shadow-2xl flex items-center justify-center text-white hover:shadow-blue-500/50 transition-all duration-300 z-50"
        >
          <MessageCircle className="w-7 h-7" />
        </motion.button>
      )}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.8 }}
            className="fixed bottom-6 right-6 w-[420px] h-[600px] z-50 shadow-2xl"
          >
            <Card className="h-full flex flex-col bg-gradient-to-br from-slate-900 to-slate-800 border-2 border-blue-500/30">
              <div className="p-4 border-b border-slate-700 bg-gradient-to-r from-blue-600 to-indigo-600">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                      <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-white">Course Advisor AI</h3>
                      <p className="text-xs text-blue-100">Powered by Google Gemini</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                      className="text-white/80 hover:text-white transition-colors p-1"
                      title="Configure API Key"
                    >
                      <Key className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setIsOpen(false)}
                      className="text-white/80 hover:text-white transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {showApiKeyInput && (
                  <div className="mt-3 space-y-2">
                    <Input
                      type="password"
                      placeholder="Paste your Gemini API key..."
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="bg-white/10 border-white/20 text-white placeholder:text-white/50 text-sm"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleSaveApiKey}
                        className="flex-1 bg-white/20 hover:bg-white/30 text-white text-xs"
                      >
                        Save Key
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => window.open('https://makersuite.google.com/app/apikey', '_blank')}
                        className="flex-1 text-white hover:bg-white/10 text-xs"
                      >
                        Get Free Key
                      </Button>
                    </div>
                    <p className="text-xs text-white/70">
                      Free. No credit card required.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, idx) => (
                  <motion.div
                    key={idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                        msg.role === 'user'
                          ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                          : 'bg-slate-800 text-slate-100 border border-slate-700'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </motion.div>
                ))}
                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-slate-800 border border-slate-700 rounded-2xl px-4 py-3 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                      <span className="text-sm text-slate-300">AI is thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSubmit} className="p-4 border-t border-slate-700 bg-slate-900/50">
                <div className="flex gap-2">
                  <Input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask about any course..."
                    disabled={isLoading}
                    className="bg-slate-800 border-slate-600 text-white placeholder:text-slate-500"
                  />
                  <Button
                    type="submit"
                    disabled={isLoading || !input.trim()}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
