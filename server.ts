import { setDefaultResultOrder } from 'node:dns';
setDefaultResultOrder('ipv4first');
import express, { Request, Response } from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';

const app = express();
app.use(cors());
app.use(express.json());

// --- DATABASE CONFIG ---
const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'enzo', // Keep your DB password here
    database: 'ai_tip_generator_db'
};

// --- INITIALIZE GEMINI AI ---
// Paste your actual Google Studio API Key inside the quotes below
const genAI = new GoogleGenerativeAI('AIzaSyAncWDkKEHepA2VxOHMsApvIqa76a0x0uo');
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

// --- AUTHENTICATION ROUTES (Unchanged) ---
app.post('/api/register', async (req: Request, res: Response) => {
    const { username, password } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [result]: any = await connection.query(
            'INSERT INTO users (username, password) VALUES (?, ?)',
            [username, password]
        );
        await connection.end();
        res.json({ message: "Registered!", userId: result.insertId });
    } catch (error) {
        res.status(400).json({ error: "Username already exists." });
    }
});

app.post('/api/login', async (req: Request, res: Response) => {
    const { username, password } = req.body;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows]: any = await connection.query(
            'SELECT id FROM users WHERE username = ? AND password = ?',
            [username, password]
        );
        await connection.end();
        if (rows.length > 0) {
            res.json({ userId: rows[0].id });
        } else {
            res.status(401).json({ error: "Invalid credentials." });
        }
    } catch (error) {
        res.status(500).json({ error: "Database error." });
    }
});

// --- GENERATOR ROUTES ---
app.post('/api/get-tip', async (req: Request, res: Response) => {
    const { topic, userId } = req.body; // 'topic' comes from your new dropdown/input

    try {
        const prompt = `Give me a study tip for ${topic}. Keep it under 40 words.`;
        const result = await model.generateContent(prompt);
        const aiResponse = result.response.text();

        // SAVE TO HISTORY
        const connection = await mysql.createConnection(dbConfig);
        await connection.query(
            'INSERT INTO ai_tips (user_id, topic_name, tip_text) VALUES (?, ?, ?)',
            [userId, topic, aiResponse]
        );
        await connection.end();

        res.json({ tip: aiResponse });
    } catch (error) {
        console.error("Database or AI Error:", error);
        res.status(500).json({ error: "Failed to save tip history" });
    }
});

app.get('/api/history/:userId', async (req: Request, res: Response) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        // We select topic_name and tip_text ordered by the newest first
        const [rows] = await connection.query(
            'SELECT topic_name, tip_text FROM ai_tips WHERE user_id = ? ORDER BY created_at DESC',
            [req.params.userId]
        );
        await connection.end();

        res.json(rows); // This returns the array [] that your Angular app is looking for
    } catch (error) {
        res.status(500).json({ error: "Could not fetch history" });
    }
});

app.listen(3000, () => console.log('Backend running on http://localhost:3000'));
// OPIONS TO START THE AI MODEL:
// Main run: npm run start:dev
// Backup run: npx cross-env NODE_OPTIONS="--dns-result-order=ipv4first" npm run start:dev