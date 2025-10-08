import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { Worker } from 'bullmq';
import XLSX from 'xlsx';
import fs from 'fs';
import { excelQueue } from './queue.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
    cors: {
        origin: '*',
    },
});

// Enable CORS for all routes
app.use(cors());
app.use(express.json());

// Store socket connections by userId
const userSockets = new Map();

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    // User identifies themselves
    socket.on('register', (userId) => {
        userSockets.set(userId, socket.id);
        console.log(`User ${userId} registered with socket ${socket.id}`);
    });

    socket.on('disconnect', () => {
        // Clean up on disconnect
        for (const [userId, socketId] of userSockets.entries()) {
            if (socketId === socket.id) {
                userSockets.delete(userId);
                console.log(`User ${userId} disconnected`);
                break;
            }
        }
    });
});

// Helper function to emit events to specific user
function emitToUser(userId, event, data) {
    const socketId = userSockets.get(userId);
    if (socketId) {
        io.to(socketId).emit(event, data);
        console.log(`✓ Emitted ${event} to user ${userId}`);
    } else {
        console.log(`✗ User ${userId} not connected`);
    }
}

// BullMQ Worker (runs in same process as server)
const connection = {
    host: 'localhost',
    port: 6379,
};

const worker = new Worker(
    'excel-download',
    async (job) => {
        const { userId, data } = job.data;

        try {
            console.log(`Processing job ${job.id} for user ${userId}`);

            // Emit progress: starting
            emitToUser(userId, 'excel:progress', {
                jobId: job.id,
                status: 'processing',
                progress: 0,
                message: 'Starting Excel generation...',
            });

            // Step 1: Create Excel file
            await job.updateProgress(30);
            const worksheet = XLSX.utils.json_to_sheet(data);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Report');

            const fileName = `report_${userId}_${Date.now()}.xlsx`;
            const filePath = `./downloads/${fileName}`;

            if (!fs.existsSync('./downloads')) {
                fs.mkdirSync('./downloads');
            }

            // Step 2: Write file
            await job.updateProgress(60);
            emitToUser(userId, 'excel:progress', {
                jobId: job.id,
                status: 'processing',
                progress: 60,
                message: 'Writing Excel file...',
            });

            XLSX.writeFile(workbook, filePath);

            await job.updateProgress(100);

            // Step 3: Emit completion event with download link
            emitToUser(userId, 'excel:complete', {
                jobId: job.id,
                status: 'completed',
                progress: 100,
                message: 'Excel file ready!',
                downloadUrl: `/api/download/${fileName}`,
                fileName: fileName,
            });

            return { success: true, fileName };
        } catch (error) {
            console.error(`Error processing job ${job.id}:`, error);

            // Emit error event
            emitToUser(userId, 'excel:error', {
                jobId: job.id,
                status: 'failed',
                message: error.message,
            });
            throw error;
        }
    },
    { connection }
);

worker.on('completed', (job) => {
    console.log(`✓ Job ${job.id} completed successfully`);
});

worker.on('failed', (job, err) => {
    console.log(`✗ Job ${job.id} failed:`, err.message);
});

console.log('Worker initialized and waiting for jobs...');

// API endpoint to trigger Excel generation
app.post('/api/generate-excel', async (req, res) => {
    const { userId, filters } = req.body;

    if (!userId) {
        return res.status(400).json({ error: 'userId is required' });
    }

    try {
        console.log(`Received request from user ${userId}`);

        // Example data - replace with your database query
        const data = [
            { id: 1, name: 'John Doe', email: 'john@example.com', amount: 1000 },
            { id: 2, name: 'Jane Smith', email: 'jane@example.com', amount: 1500 },
            { id: 3, name: 'Bob Johnson', email: 'bob@example.com', amount: 2000 },
        ];

        // Add job to queue
        const job = await excelQueue.add('generate-excel', {
            userId,
            data,
            filters,
        });

        console.log(`Job ${job.id} added to queue for user ${userId}`);

        res.json({
            success: true,
            message: 'Excel generation started',
            jobId: job.id,
        });
    } catch (error) {
        console.error('Error creating job:', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Endpoint to download the generated file
app.get('/api/download/:fileName', (req, res) => {
    const filePath = `./downloads/${req.params.fileName}`;
    res.download(filePath, (err) => {
        if (err) {
            console.error('Download error:', err);
            res.status(404).json({ error: 'File not found' });
        }
    });
});

const PORT = process.env.PORT || 3000;

httpServer.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`📊 Worker ready to process jobs`);
    console.log(`🔌 Socket.IO ready for connections`);
});