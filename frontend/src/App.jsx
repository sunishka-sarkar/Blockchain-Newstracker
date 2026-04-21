import { uploadToIPFS } from './utils/pinata';
import { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { CONTRACT_ADDRESS, CONTRACT_ABI } from './config';
import './App.css';

function App() {
  const [account, setAccount] = useState("");
  const [contract, setContract] = useState(null);
  const [articles, setArticles] = useState([]);
  const [loadingFeed, setLoadingFeed] = useState(false);
  
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);

  const [selectedArticle, setSelectedArticle] = useState(null);
  const [isLoadingContent, setIsLoadingContent] = useState(false);
  const [historyFilter, setHistoryFilter] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        setAccount(accounts[0]);
        const provider = new ethers.BrowserProvider(window.ethereum);
        const signer = await provider.getSigner();
        setContract(new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer));
      } catch (err) { console.error(err); }
    } else { alert("Install MetaMask!"); }
  };

  const fetchArticles = async () => {
    if (!contract) return;
    setLoadingFeed(true);
    try {
      const count = await contract.articleCount();
      let temp = [];
      for (let i = Number(count); i >= 1; i--) {
        const art = await contract.getArticle(i);
        // CRITICAL FIX: Reading from the array returned by your specific contract
        temp.push({
          id: Number(art[0]), 
          publisher: art[1], 
          contentHash: art[2],
          timestamp: new Date(Number(art[3]) * 1000).toLocaleString(),
          originalArticleId: Number(art[4]), 
          isEdit: art[5]
        });
      }
      setArticles(temp);
    } catch (err) { console.error("Fetch Error:", err); }
    setLoadingFeed(false);
  };

  const readArticle = async (article) => {
    setIsLoadingContent(true);
    try {
      const response = await fetch(`https://gateway.pinata.cloud/ipfs/${article.contentHash}`);
      const data = await response.json();
      setSelectedArticle({ ...article, fullTitle: data.title, fullContent: data.content });
    } catch (err) { alert("Error fetching IPFS content"); }
    setIsLoadingContent(false);
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    setIsPublishing(true);
    try {
      const hash = await uploadToIPFS(title, content, account);
      const tx = await contract.publishArticle(hash);
      await tx.wait();
      setTitle(""); setContent(""); fetchArticles();
    } catch (err) { console.error(err); }
    setIsPublishing(false);
  };

  const handleEdit = async (originalId) => {
    setIsPublishing(true);
    try {
      const hash = await uploadToIPFS(`UPDATE: ${editTitle}`, editContent, account);
      const tx = await contract.editArticle(originalId, hash);
      await tx.wait();
      setEditingId(null); setEditTitle(""); setEditContent(""); fetchArticles();
    } catch (err) { console.error(err); }
    setIsPublishing(false);
  };

  useEffect(() => { if (contract) fetchArticles(); }, [contract]);

  const displayArticles = articles.filter(art => {
    const matchesSearch = art.contentHash.includes(searchQuery) || art.publisher.toLowerCase().includes(searchQuery.toLowerCase());
    if (historyFilter) return art.id === historyFilter || art.originalArticleId === historyFilter;
    return matchesSearch;
  });

  return (
    <div className="app-container">
      <nav className="navbar">
        <h1>⚡ BlockPress</h1>
        {account ? <div className="wallet-badge">🟢 {account.slice(0,6)}...{account.slice(-4)}</div> : <button className="primary-btn" style={{width:'auto'}} onClick={connectWallet}>Connect Wallet</button>}
      </nav>

      {selectedArticle && (
        <div className="modal-overlay" onClick={() => setSelectedArticle(null)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h2 className="modal-title">{selectedArticle.fullTitle}</h2>
            <p style={{color: '#94a3b8', fontSize: '0.9rem'}}>Author: {selectedArticle.publisher}</p>
            <hr style={{borderColor: '#334155', margin: '20px 0'}}/>
            <div className="modal-text">{selectedArticle.fullContent}</div>
            <button className="submit-btn" style={{marginTop:'30px'}} onClick={() => setSelectedArticle(null)}>Close Reader</button>
          </div>
        </div>
      )}

      <main>
        {contract && (
          <div className="dashboard-grid">
            <section className="card">
              <h2>Publish News</h2>
              <form className="publish-form" onSubmit={handlePublish}>
                <input className="form-input" placeholder="Headline..." value={title} onChange={e => setTitle(e.target.value)} disabled={isPublishing} />
                <textarea className="form-textarea" placeholder="Full Report..." style={{height:'200px'}} value={content} onChange={e => setContent(e.target.value)} disabled={isPublishing} />
                <button className="submit-btn" disabled={isPublishing}>{isPublishing ? "Broadcasting..." : "Publish to Ledger"}</button>
              </form>
            </section>

            <section className="card">
              <h2>News Ledger</h2>
              {historyFilter && (
                <div className="history-alert">
                  <span>Tracking Audit Trail for Article #{historyFilter}</span>
                  <button className="primary-btn" style={{width:'auto', padding:'5px 15px'}} onClick={() => setHistoryFilter(null)}>Exit History View</button>
                </div>
              )}
              <input className="form-input" style={{marginBottom:'30px'}} placeholder="Filter by CID or Address..." onChange={e => setSearchQuery(e.target.value)} />
              
              {loadingFeed ? <p>Syncing...</p> : displayArticles.map(art => (
                <div key={art.id} className="article-item">
                  <div className="article-meta">
                    <span>
                      <strong>ID: #{art.id}</strong>
                      {art.isEdit ? <span className="badge" style={{background: '#92400e'}}>MODIFIED</span> : <span className="badge" style={{background: '#065f46'}}>ORIGINAL</span>}
                    </span>
                    <span>{art.timestamp}</span>
                  </div>
                  
                  <button className="primary-btn" onClick={() => readArticle(art)} disabled={isLoadingContent}>
                    {isLoadingContent ? "Loading..." : "Read Full Story"}
                  </button>

                  <div style={{display:'flex', gap:'10px'}}>
                    <button className="primary-btn" style={{borderColor:'#334155', color:'#94a3b8'}} onClick={() => setHistoryFilter(art.id)}>History</button>
                    {account && art.publisher.toLowerCase() === account.toLowerCase() && !art.isEdit && (
                      <button className="primary-btn" style={{borderColor:'#fbbf24', color:'#fbbf24'}} onClick={() => setEditingId(art.id)}>Update</button>
                    )}
                  </div>

                  {editingId === art.id && (
                    <div className="edit-box">
                      <input className="form-input" placeholder="New Headline" onChange={e => setEditTitle(e.target.value)} />
                      <textarea className="form-textarea" placeholder="Updated Report Content" onChange={e => setEditContent(e.target.value)} />
                      <button className="submit-btn" onClick={() => handleEdit(art.id)}>Confirm Update</button>
                      <button className="primary-btn" style={{marginTop:'10px', border:'none'}} onClick={() => setEditingId(null)}>Cancel</button>
                    </div>
                  )}
                </div>
              ))}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;