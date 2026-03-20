import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Setup file paths for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Ensure the generated directory exists inside the frontend's public folder
const generatedDir = path.join(__dirname, '..', 'public', 'generated');
if (!fs.existsSync(generatedDir)) {
    fs.mkdirSync(generatedDir, { recursive: true });
}

// POST /generate-image
app.post('/generate-image', async (req, res) => {
    try {
        const { prompt } = req.body;

        if (!prompt) {
            return res.status(400).json({ error: 'Prompt is required' });
        }

        console.log(`Generating image for prompt: "${prompt}"...`);

        // Use Pollinations.ai free API (No key required, Stable Diffusion)
        // Adding random seed ensures unique results per call
        // nologo removes the watermark, enhance adds better quality
        const encodedPrompt = encodeURIComponent(prompt);
        const seed = Math.floor(Math.random() * 10000000);
        const imageUrl = `https://image.pollinations.ai/prompt/${encodedPrompt}?seed=${seed}&nologo=true&enhance=true`;

        // Fetch the generated AI image from the URL as a buffer
        const response = await fetch(imageUrl);

        if (!response.ok) {
            throw new Error(`Failed to generate image: ${response.statusText}`);
        }

        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        // Create filename and save to local disk
        const timestamp = new Date().getTime();
        const filename = `generated-${timestamp}.png`;
        const filepath = path.join(generatedDir, filename);

        // Write binary file securely
        fs.writeFileSync(filepath, buffer);

        console.log(`Image successfully generated and saved to: ${filepath}`);

        // Return the client-accessible public URL
        res.status(200).json({
            success: true,
            imageUrl: `/generated/${filename}`
        });

    } catch (error) {
        console.error('Error generating image:', error);
        res.status(500).json({ error: 'Failed to generate image hardware/service side.' });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`\n===========================================`);
    console.log(`Image Generation Server active on port ${PORT}`);
    console.log(`Endpoint ready at: http://localhost:${PORT}/generate-image`);
    console.log(`Saving images to: ${generatedDir}`);
    console.log(`===========================================\n`);
});
