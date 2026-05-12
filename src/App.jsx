import { useReducer, useState } from 'react';
import { appReducer, initialState } from './reducer';
import { Shield, AlertTriangle, CheckCircle2, Info, User, Package, Clock } from 'lucide-react';
import './index.css';

function App() {
  const [state, dispatch] = useReducer(appReducer, initialState);
  const [currentUser, setCurrentUser] = useState('Alice');
  const [processingItems, setProcessingItems] = useState({});
  const [reconcileValues, setReconcileValues] = useState({});

  const handleConsume = async (itemId) => {
    // Start processing state to disable button visually, but we DO NOT lock state in reducer yet.
    // This allows two people to click simultaneously before the state resolves.
    setProcessingItems(prev => ({ ...prev, [itemId]: true }));
    
    dispatch({ 
      type: 'ADD_LOG', 
      payload: { message: `${currentUser} initiated consumption of item... (Simulating network latency)`, type: 'info' } 
    });

    // Simulating network latency (Scenario 1: Race Condition)
    await new Promise(resolve => setTimeout(resolve, 1500));

    dispatch({ type: 'COMMIT_CONSUME', payload: { itemId, userId: currentUser } });
    
    setProcessingItems(prev => ({ ...prev, [itemId]: false }));
  };

  const handleMarkStatus = (itemId, newStatus) => {
    dispatch({ type: 'MARK_STATUS', payload: { itemId, newStatus } });
  };

  const handleRequest = (itemId) => {
    dispatch({ type: 'CREATE_REQUEST', payload: { itemId, requester: currentUser } });
  };

  const handleApprove = (requestId) => {
    dispatch({ type: 'APPROVE_REQUEST', payload: { requestId } });
  };

  const handleReconcile = (itemId) => {
    const value = parseInt(reconcileValues[itemId], 10);
    if (!isNaN(value) && value >= 0) {
      dispatch({ type: 'RECONCILE_INVENTORY', payload: { itemId, actualQuantity: value, user: currentUser } });
      setReconcileValues(prev => ({ ...prev, [itemId]: '' }));
    }
  };

  const getLogIcon = (type) => {
    switch(type) {
      case 'success': return <CheckCircle2 size={16} />;
      case 'error': return <AlertTriangle size={16} />;
      case 'warning': return <AlertTriangle size={16} />;
      default: return <Info size={16} />;
    }
  };

  return (
    <div className="app-container">
      <div className="header">
        <h1><Shield size={36} color="#3b82f6" /> FridgePolice</h1>
        <div className="user-selector">
          <User size={20} />
          <select value={currentUser} onChange={e => setCurrentUser(e.target.value)}>
            <option value="Alice">Alice</option>
            <option value="Bob">Bob</option>
            <option value="Charlie">Charlie</option>
          </select>
        </div>
      </div>

      <div className="main-content">
        <div className="card">
          <h2 className="card-title"><Package size={20} /> Inventory (Scenario 3: Ketchup Paradox)</h2>
          <p style={{marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--text-muted)'}}>
            Notice how there are two "Heinz Ketchup" items. They are differentiated by their UUIDs and Owners, preventing namespace collisions.
          </p>
          
          <div className="inventory-grid">
            {state.inventory.map(item => (
              <div key={item.id} className={`inventory-item ${item.quantity === 1 ? 'scenario-highlight' : ''}`}>
                <div className="item-header">
                  <span className="item-name">{item.name}</span>
                  <span className="item-owner">{item.owner}'s</span>
                </div>
                <div className="item-id">ID: {item.id}</div>
                
                <div className="item-stats">
                  <span className="item-qty">{item.quantity}</span>
                  <span className={`status-badge status-${item.status}`}>{item.status}</span>
                </div>

                <div className="item-actions">
                  <div className="flex-row">
                    <button 
                      className="btn" 
                      onClick={() => handleConsume(item.id)}
                      disabled={processingItems[item.id] || item.quantity === 0 || item.status !== 'Available'}
                    >
                      {processingItems[item.id] ? <Clock size={16} /> : 'Consume'}
                    </button>
                    <button 
                      className="btn" 
                      onClick={() => handleRequest(item.id)}
                      disabled={item.quantity === 0 || item.status !== 'Available'}
                    >
                      Request
                    </button>
                  </div>

                  <div className="flex-row">
                    <button 
                      className="btn btn-warning" 
                      onClick={() => handleMarkStatus(item.id, 'Spoiled')}
                      disabled={item.status !== 'Available'}
                    >
                      Spoiled
                    </button>
                    <button 
                      className="btn btn-danger" 
                      onClick={() => handleMarkStatus(item.id, 'Discarded')}
                      disabled={item.status === 'Discarded'}
                    >
                      Discard
                    </button>
                  </div>

                  <div className="reconcile-form">
                    <input 
                      type="number" 
                      min="0"
                      className="reconcile-input" 
                      placeholder="Qty"
                      value={reconcileValues[item.id] ?? ''}
                      onChange={e => setReconcileValues({ ...reconcileValues, [item.id]: e.target.value })}
                    />
                    <button 
                      className="btn" 
                      style={{flex: 1}}
                      onClick={() => handleReconcile(item.id)}
                    >
                      Audit
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{marginTop: '2rem'}}>
          <h2 className="card-title">Pending Requests (Scenario 2: Ghost Approval)</h2>
          <p style={{marginBottom: '1rem', fontSize: '0.9rem', color: 'var(--text-muted)'}}>
            If you mark the Steak as Spoiled, Bob's Approved request will automatically turn Void.
          </p>
          <div className="requests-list">
            {state.requests.length === 0 && <p style={{color: 'var(--text-muted)'}}>No requests.</p>}
            {state.requests.map(req => {
              const item = state.inventory.find(i => i.id === req.itemId);
              return (
                <div key={req.id} className="request-item">
                  <div>
                    <strong>{req.requester}</strong> wants <strong>{item?.name}</strong> ({item?.owner}'s)
                    <div style={{fontSize: '0.8rem', color: 'var(--text-muted)'}}>Req ID: {req.id}</div>
                  </div>
                  <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
                    <span className={`status-badge status-${req.status === 'Void' ? 'Discarded' : req.status === 'Approved' ? 'Available' : 'Spoiled'}`}>
                      {req.status}
                    </span>
                    {req.status === 'Pending' && currentUser === item?.owner && (
                      <button className="btn" onClick={() => handleApprove(req.id)}>Approve</button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="sidebar">
        <div className="card" style={{height: '100%'}}>
          <h2 className="card-title">State Event Feed</h2>
          <div className="logs-container">
            {state.logs.map(log => (
              <div key={log.id} className={`log-entry ${log.type}`}>
                <div className="log-time">{new Date(log.timestamp).toLocaleTimeString()}</div>
                <div className="log-msg" style={{display: 'flex', gap: '0.5rem'}}>
                  <span style={{marginTop: '2px'}}>{getLogIcon(log.type)}</span>
                  {log.message}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
