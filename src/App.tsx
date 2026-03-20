import { useState, useEffect } from 'react';
import './App.css';

interface Dataset {
  name: string;
  format: string;
  size: number;
  status: string;
  expiresAt: string;
  createdAt: string;
}

const ACCOUNT = process.env.REACT_APP_PHARMASERVES_ADDRESS || '';
const API_KEY = process.env.REACT_APP_SHELBY_API_KEY || '';

const INDEXER_URL = 'https://api.testnet.aptoslabs.com/nocode/v1/public/cmlfqs5wt00qrs601zt5s4kfj/v1/graphql';

const FORMAT_DESCRIPTIONS: Record<string, string> = {
  VCF: 'Variant Call Format — genomic variants and SNPs',
  FASTQ: 'Raw sequencing reads from next-gen sequencing',
  SAM: 'Sequence Alignment Map — read alignments',
  BAM: 'Binary Alignment Map — compressed alignments',
  FASTA: 'Reference genome sequences',
};

const PRICES: Record<string, string> = {
  VCF: '0.01 ShelbyUSD / read',
  FASTQ: '0.02 ShelbyUSD / read',
  SAM: '0.02 ShelbyUSD / read',
  BAM: '0.02 ShelbyUSD / read',
  FASTA: '0.01 ShelbyUSD / read',
};

function getFormat(name: string): string {
  if (name.endsWith('.vcf')) return 'VCF';
  if (name.endsWith('.fastq')) return 'FASTQ';
  if (name.endsWith('.sam')) return 'SAM';
  if (name.endsWith('.bam')) return 'BAM';
  if (name.endsWith('.fasta') || name.endsWith('.fa')) return 'FASTA';
  return 'Unknown';
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function App() {
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDataset, setSelectedDataset] = useState<Dataset | null>(null);
  const [grantRequested, setGrantRequested] = useState(false);

  useEffect(() => {
    fetchDatasets();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchDatasets = async () => {
    try {
      setLoading(true);
      const query = `
        query {
          blobs(
            where: {
              owner: { _eq: "${ACCOUNT}" }
            }
          ) {
            blob_name
            size
            expires_at
            created_at
            is_written
            is_deleted
          }
        }
      `;

      const res = await fetch(INDEXER_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${API_KEY}`,
        },
        body: JSON.stringify({ query }),
      });

      const json = await res.json();
      console.log('Indexer response:', JSON.stringify(json, null, 2));

      const blobs = (json?.data?.blobs || []).filter((b: any) => b.is_deleted === "0");

const mapped: Dataset[] = blobs.map((b: any) => ({
  name: b.blob_name.includes('/') ? b.blob_name.split('/').slice(1).join('/') : b.blob_name,
  format: getFormat(b.blob_name),
  size: parseInt(b.size),
  status: b.is_written === "1" ? 'stored' : 'pending',
  expiresAt: new Date(parseInt(b.expires_at) / 1000).toLocaleDateString(),
  createdAt: new Date(parseInt(b.created_at) / 1000).toLocaleDateString(),
}));

      setDatasets(mapped);
    } catch (e: any) {
      setError('Failed to load datasets. Check your API key and network.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAccess = (dataset: Dataset) => {
    setSelectedDataset(dataset);
    setGrantRequested(false);
  };

  const handleGrantAccess = () => {
    setGrantRequested(true);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">🧬</span>
            <span className="logo-text">PharmaServes</span>
          </div>
          <div className="header-sub">
            Decentralized Genomic Data Marketplace — Shelby Testnet
          </div>
        </div>
      </header>

      <main className="main">
        <div className="hero">
          <h1>African Genomic Data,<br />For the World</h1>
          <p>Stream genomic datasets directly into your drug discovery pipeline. Pay per read. African biobanks earn in real time.</p>
          <div className="stats">
            <div className="stat">
              <span className="stat-number">{datasets.length}</span>
              <span className="stat-label">Datasets</span>
            </div>
            <div className="stat">
              <span className="stat-number">{datasets.filter(d => d.status === 'stored').length}</span>
              <span className="stat-label">Available</span>
            </div>
            <div className="stat">
              <span className="stat-number">537ms</span>
              <span className="stat-label">Avg Read</span>
            </div>
            <div className="stat">
              <span className="stat-number">16</span>
              <span className="stat-label">Storage Nodes</span>
            </div>
          </div>
        </div>

        <div className="section">
          <h2>Available Datasets</h2>
          {loading && <div className="loading">Loading datasets from Shelby testnet...</div>}
          {error && <div className="error">{error}</div>}
          {!loading && !error && datasets.length === 0 && (
            <div className="loading">No datasets found for this account.</div>
          )}
          {!loading && !error && datasets.length > 0 && (
            <div className="dataset-grid">
              {datasets.map((d, i) => (
                <div key={i} className={`dataset-card ${d.status === 'stored' ? 'available' : 'pending'}`}>
                  <div className="card-header">
                    <span className={`format-badge ${d.format.toLowerCase()}`}>{d.format}</span>
                    <span className={`status-badge ${d.status}`}>
                      {d.status === 'stored' ? '✓ Available' : '⏳ Pending'}
                    </span>
                  </div>
                  <div className="card-name">{d.name.split('/').pop()}</div>
                  <div className="card-path">{d.name}</div>
                  <div className="card-desc">
                    {FORMAT_DESCRIPTIONS[d.format] || 'Genomic dataset'}
                  </div>
                  <div className="card-meta">
                    <span>{formatSize(d.size)}</span>
                    <span>Added {d.createdAt}</span>
                    <span>Expires {d.expiresAt}</span>
                  </div>
                  <div className="card-price">{PRICES[d.format] || '0.01 ShelbyUSD / read'}</div>
                  {d.status === 'stored' && (
                    <button className="btn-access" onClick={() => handleRequestAccess(d)}>
                      Request Access
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="section">
          <h2>Why PharmaServes?</h2>
          <div className="features">
            <div className="feature">
              <div className="feature-icon">⚡</div>
              <h3>Sub-second Reads</h3>
              <p>537ms average read latency from decentralized storage. Stream genomic regions directly into AlphaFold or AutoDock Vina.</p>
            </div>
            <div className="feature">
              <div className="feature-icon">🔐</div>
              <h3>Encrypted Access</h3>
              <p>Time-limited encrypted grants. Biobanks control exactly who accesses their data and for how long.</p>
            </div>
            <div className="feature">
              <div className="feature-icon">💰</div>
              <h3>Fair Compensation</h3>
              <p>African biobanks earn ShelbyUSD micropayments in real time, every read. No middlemen.</p>
            </div>
            <div className="feature">
              <div className="feature-icon">🌍</div>
              <h3>African First</h3>
              <p>Built specifically for African genomic diversity — the most underrepresented data in global drug discovery.</p>
            </div>
          </div>
        </div>
      </main>

      {selectedDataset && (
        <div className="modal-overlay" onClick={() => setSelectedDataset(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedDataset(null)}>✕</button>
            <h2>Request Access</h2>
            <div className="modal-dataset">
              <span className={`format-badge ${selectedDataset.format.toLowerCase()}`}>
                {selectedDataset.format}
              </span>
              <span className="modal-name">{selectedDataset.name.split('/').pop()}</span>
            </div>
            <div className="modal-detail">
              <span>Size</span><span>{formatSize(selectedDataset.size)}</span>
              <span>Price</span><span>{PRICES[selectedDataset.format]}</span>
              <span>Access Duration</span><span>24 hours</span>
              <span>Expires</span><span>{selectedDataset.expiresAt}</span>
            </div>
            {!grantRequested ? (
              <>
                <p className="modal-note">
                  You will receive an encrypted 24-hour access grant. Decrypt it using pharmaserves-sdk to stream this dataset directly into your research pipeline.
                </p>
                <button className="btn-confirm" onClick={handleGrantAccess}>
                  Confirm Access Request
                </button>
              </>
            ) : (
              <div className="grant-success">
                <div className="grant-icon">✓</div>
                <h3>Access Grant Issued</h3>
                <p>Your encrypted 24-hour grant has been generated. Use pharmaserves-sdk to decrypt and stream this dataset.</p>
                <code>npm install pharmaserves-sdk</code>
              </div>
            )}
          </div>
        </div>
      )}

      <footer className="footer">
        <div className="footer-inner">
          <span>PharmaServes — Built on Shelby Protocol</span>
          <div className="footer-links">
            <a href="https://github.com/bennytimz/pharmaserves" target="_blank" rel="noreferrer">GitHub</a>
            <a href="https://www.npmjs.com/package/pharmaserves-sdk" target="_blank" rel="noreferrer">npm</a>
            <a href="https://shelby.xyz" target="_blank" rel="noreferrer">Shelby</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;