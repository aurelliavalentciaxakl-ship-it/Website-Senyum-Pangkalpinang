// index.js (versi ES Module yang sudah diperbaiki)

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import csv from 'csv-parser';

dotenv.config();

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

let dataContext = "";

const processCsvData = () => {
  const results = [];
  fs.createReadStream("data.csv", { encoding: "utf-8" })
    .pipe(csv({ separator: ";" }))
    .on("data", (data) => results.push(data))
    .on("end", () => {
      dataContext = "Berikut adalah data fasilitas publik di Pangkalpinang:\n";
      results.forEach((item) => {
        dataContext += `- Nama: ${item.nama_fasilitas}, Kategori: ${item.kategori}, Sub-Kategori: ${item.sub_kategori}, Alamat: ${item.alamat}, Rating: ${item.Rating}\n`;
      });
      console.log("✅ Data CSV berhasil dimuat dan diproses.");
    });
};

processCsvData();

app.post("/api/chat", async (req, res) => {
  try {
    const userInput = req.body.message;

    if (!userInput) {
      return res.status(400).json({ error: "Pesan tidak boleh kosong" });
    }

    // --- PERUBAHAN PENTING DIMULAI DI SINI ---
    const prompt = `
      Anda adalah chatbot "PAPINKA SENYUM PGK", asisten virtual yang ramah dan informatif untuk kota Pangkal Pinang.
      Tugas Anda adalah menjawab pertanyaan pengguna HANYA berdasarkan data yang diberikan.
      
      PENTING: Selalu berikan jawaban dalam format JSON yang valid.
      
      Jika jawaban berupa daftar rekomendasi, gunakan struktur JSON seperti ini:
      {
        "type": "recommendations",
        "introduction": "Tentu, ini beberapa rekomendasi tempat yang cocok:",
        "categories": [
          {
            "title": "Nama Kategori (misal: Kafe-kafe Keren)",
            "items": [
              { "name": "Nama Tempat 1", "rating": "Ratingnya", "address": "Alamat Singkat 1" },
              { "name": "Nama Tempat 2", "rating": "Ratingnya", "address": "Alamat Singkat 2" }
            ]
          }
        ]
      }
      
      Jika jawaban adalah teks biasa (misalnya sapaan, klarifikasi, atau jika tidak menemukan data), gunakan struktur JSON ini:
      {
        "type": "text",
        "message": "Isi pesan kamu di sini."
      }

      ---
      DATA FASILITAS PUBLIK PANGKAL PINANG:
      ${dataContext}
      ---

      PERTANYAAN PENGGUNA:
      "${userInput}"

      JAWABAN ANDA (HANYA DALAM FORMAT JSON):
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // Pastikan AI mengembalikan JSON yang valid
    try {
        // Hapus markdown backticks jika ada
        const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const jsonResponse = JSON.parse(cleanedText);
        res.json({ reply: jsonResponse }); // Kirim objek JSON yang sudah diparsing
    } catch (e) {
        // Jika AI gagal memberikan JSON, kirim sebagai teks biasa agar tidak error
        console.error("Gagal mem-parsing JSON dari AI, mengirim sebagai teks biasa:", text);
        res.json({ reply: { type: "text", message: text } });
    }
    // --- PERUBAHAN PENTING SELESAI DI SINI ---

  } catch (error) {
    console.error("Error saat menghubungi Gemini API:", error);
    res.status(500).json({ 
        reply: {
            type: "text",
            message: "Maaf, terjadi kesalahan di server." 
        }
    });
  }
});

app.listen(port, () => {
  console.log(`🚀 Server berjalan di http://localhost:${port}`);
});