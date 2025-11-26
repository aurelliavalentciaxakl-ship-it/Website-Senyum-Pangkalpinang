// chatbot.tsx

import { useEffect, useRef, useState } from "react";
import { IoSend } from "react-icons/io5";
// PERUBAHAN: Impor ikon bintang
import { FaStar } from "react-icons/fa"; 

// Tipe data untuk pesan
type MessagePayload = {
  type: 'text';
  message: string;
} | {
  type: 'recommendations';
  introduction: string;
  categories: {
    title: string;
    items: {
      name: string;
      rating: string;
      address: string;
    }[];
  }[];
};

type Msg = { 
  sender: "user" | "bot"; 
  payload: MessagePayload | string; // Payload bisa string (user) atau objek (bot)
};

// --- KOMPONEN BARU UNTUK KARTU REKOMENDASI ---
const RecommendationCard = ({ category }: { category: MessagePayload['categories'][0] }) => {
  return (
    <div className="bg-white p-4 rounded-lg shadow-md border border-gray-200">
      <h3 className="font-bold text-md text-gray-800 mb-3">{category.title}</h3>
      <div className="space-y-3">
        {category.items.map((item, index) => (
          <div key={index} className="border-t pt-3">
            <p className="font-semibold text-blue-600">{item.name}</p>
            <div className="flex items-center gap-1 text-sm text-yellow-500 mt-1">
              <FaStar />
              <span>{item.rating}</span>
            </div>
            {item.address && <p className="text-xs text-gray-500 mt-1">{item.address}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};


export default function Chatbot() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([
      { sender: "bot", payload: { type: 'text', message: "Halo! 👋 Ada yang bisa saya bantu terkait fasilitas di Pangkal Pinang?" } }
    ]);
  }, []);
  
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    const userMessage = input.trim();
    if (!userMessage || isLoading) return;

    const newMessages: Msg[] = [...messages, { sender: "user", payload: userMessage }];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);

    // Indikator loading
    setMessages(prev => [...prev, { sender: 'bot', payload: { type: 'text', message: '...' } }]);

    try {
      const response = await fetch('http://localhost:3001/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      });

      if (!response.ok) throw new Error('Gagal mendapatkan respon dari server.');

      const data = await response.json();
      const botReply = data.reply || { type: 'text', message: "Maaf, terjadi kesalahan." };
      
      setMessages(prev => [...prev.slice(0, -1), { sender: "bot", payload: botReply }]);

    } catch (error) {
      console.error("Error:", error);
      const errorPayload = { type: 'text', message: "Waduh, koneksi sepertinya bermasalah." };
      setMessages(prev => [...prev.slice(0, -1), { sender: "bot", payload: errorPayload }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-[400px] h-[600px] bg-white shadow-xl rounded-2xl flex flex-col overflow-hidden">
      <div className="bg-blue-600 text-white text-center py-4 font-bold text-lg shadow-md z-10">
        PAPINKA SENYUM PGK
      </div>

      <div className="flex-1 p-4 space-y-4 overflow-y-auto bg-gray-50">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] ${msg.sender === 'user' ? 'bg-blue-500 text-white rounded-xl px-4 py-2 shadow-sm' : ''}`}>
              {/* --- LOGIKA RENDERING BERDASARKAN TIPE PAYLOAD --- */}
              {typeof msg.payload === 'string' ? (
                // Pesan dari user
                <p>{msg.payload}</p>
              ) : msg.payload.type === 'text' ? (
                // Pesan teks dari bot
                <div className="bg-white text-gray-800 rounded-xl px-4 py-2 shadow-sm">
                  {msg.payload.message}
                </div>
              ) : (
                // Pesan rekomendasi dari bot (dalam bentuk kartu)
                <div className="space-y-3">
                  {msg.payload.introduction && <p className="bg-white text-gray-800 rounded-xl px-4 py-2 shadow-sm mb-2">{msg.payload.introduction}</p>}
                  {msg.payload.categories.map((cat, index) => (
                    <RecommendationCard key={index} category={cat} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t flex items-center gap-2 bg-white">
        <input
          type="text"
          className="flex-1 border bg-gray-100 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
          placeholder="Ketik pesan..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          disabled={isLoading}
        />
        <button
          onClick={handleSend}
          className="bg-blue-500 text-white p-3 rounded-full hover:bg-blue-600 disabled:bg-blue-300 transition-all duration-200"
          disabled={isLoading || !input.trim()}
        >
          <IoSend size={18} />
        </button>
      </div>
    </div>
  );
}