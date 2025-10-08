import { Queue } from 'bullmq';

const connection = {
    host: 'localhost',
    port: 6379,
};

export const excelQueue = new Queue('excel-download', { connection });