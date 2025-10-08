import { useState, useEffect } from 'react';
import io from 'socket.io-client';
import './App.css';

const SERVER_URL = 'http://localhost:3000';
const USER_ID = 'user123';

function App() {
  const [status, setStatus] = useState('Ready');
  const [progress, setProgress] = useState(0);
  const [isGenerating, setIsGenerating] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState(null);
  const [fileName, setFileName] = useState(null);
  const [logs, setLogs] = useState([]);

  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { message, type, timestamp }]);
    console.log(`[${timestamp}] ${message}`);
  };

  useEffect(() => {
    // Initialize Socket.IO connection
    const socketConnection = io(SERVER_URL);

    socketConnection.on('connect', () => {
      addLog('✓ Connected to server!', 'success');
      socketConnection.emit('register', USER_ID);
      addLog(`Registering user: ${USER_ID}`, 'info');
    });

    socketConnection.on('connect_error', (error) => {
      addLog(`✗ Connection error: ${error.message}`, 'error');
    });

    socketConnection.on('disconnect', () => {
      addLog('Disconnected from server', 'error');
    });

    socketConnection.on('excel:progress', (data) => {
      addLog(`Progress: ${data.progress}% - ${data.message}`, 'success');
      setStatus(data.message);
      setProgress(data.progress);
    });

    socketConnection.on('excel:complete', (data) => {
      addLog(`✓ Excel ready! File: ${data.fileName}`, 'success');
      setStatus('✅ ' + data.message);
      setProgress(100);
      setDownloadUrl(SERVER_URL + data.downloadUrl);
      setFileName(data.fileName);
      setIsGenerating(false);
      addLog('✓ File ready! Click the download button to get your file.', 'success');
    });

    socketConnection.on('excel:error', (data) => {
      addLog(`✗ Error: ${data.message}`, 'error');
      setStatus(`Error: ${data.message}`);
      setIsGenerating(false);
    });

    addLog('Page loaded. Click "Generate Excel" to start.', 'info');

    // Cleanup on unmount
    return () => {
      socketConnection.disconnect();
    };
  }, []);

  const generateExcel = async () => {
    try {
      setIsGenerating(true);
      setStatus('Requesting...');
      setProgress(0);
      setDownloadUrl(null);
      setFileName(null);

      addLog('Sending request to generate Excel...', 'info');

      const response = await fetch(`${SERVER_URL}/api/generate-excel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: USER_ID, filters: {} })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      addLog(`✓ Job created: ${result.jobId}`, 'success');
      addLog('Waiting for worker to process...', 'info');

    } catch (error) {
      addLog(`✗ Fetch error: ${error.message}`, 'error');
      setStatus(`Error: ${error.message}`);
      setIsGenerating(false);
    }
  };

  const downloadFile = async () => {
    try {
      addLog('Downloading file...', 'success');

      const response = await fetch(downloadUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      addLog('✓ File downloaded successfully!', 'success');
    } catch (error) {
      addLog(`✗ Download failed: ${error.message}`, 'error');
    }
  };

  return (
    <div className="app">
      <div className="container">
        <h1>Excel Download with Real-time Updates</h1>

        <button
          className="btn btn-primary"
          onClick={generateExcel}
          disabled={isGenerating}
        >
          {isGenerating ? 'Generating...' : 'Generate Excel'}
        </button>

        <div className="status-section">
          <div className="status-item">
            <strong>Status:</strong> <span className={status.includes('✅') ? 'success-text' : ''}>{status}</span>
          </div>

          <div className="status-item">
            <strong>Progress:</strong> <span className="progress-text">{progress}%</span>
          </div>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          >
            {progress}%
          </div>
        </div>

        {downloadUrl && (
          <button
            className="btn btn-success download-btn"
            onClick={downloadFile}
          >
            📥 Download Your Excel File
          </button>
        )}

        <h3>Debug Logs:</h3>
        <div className="logs">
          {[...logs].reverse().map((log, index) => (
            <div key={index} className={`log-item ${log.type}`}>
              [{log.timestamp}] {log.message}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default App;