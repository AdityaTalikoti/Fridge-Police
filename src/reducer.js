import { v4 as uuidv4 } from 'uuid';

export const initialState = {
  inventory: [
    { id: 'uuid-ketchup-1', name: 'Heinz Ketchup', owner: 'Alice', quantity: 1, status: 'Available' },
    { id: 'uuid-ketchup-2', name: 'Heinz Ketchup', owner: 'Bob', quantity: 1, status: 'Available' },
    { id: 'uuid-eggs', name: 'Eggs', owner: 'Shared', quantity: 4, status: 'Available' },
    { id: 'uuid-steak', name: 'Steak', owner: 'Alice', quantity: 1, status: 'Available' }
  ],
  requests: [
    { id: 'req-1', itemId: 'uuid-steak', requester: 'Bob', status: 'Approved' }
  ],
  logs: [
    { id: uuidv4(), timestamp: Date.now(), message: 'System initialized', type: 'info' }
  ]
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'COMMIT_CONSUME': {
      const { itemId, userId } = action.payload;
      const item = state.inventory.find(i => i.id === itemId);
      
      if (!item) return state;
      
      if (item.quantity < 1) {
        const errorLog = {
          id: uuidv4(),
          timestamp: Date.now(),
          message: `Error: Request from ${userId} rejected. Quantity Insufficient for ${item.name} (${item.owner}'s).`,
          type: 'error'
        };
        return { ...state, logs: [errorLog, ...state.logs] };
      }

      const newInventory = state.inventory.map(i => 
        i.id === item.id ? { ...i, quantity: i.quantity - 1 } : i
      );
      
      const successLog = {
        id: uuidv4(),
        timestamp: Date.now(),
        message: `Success: ${userId} consumed 1 ${item.name} (${item.owner}'s).`,
        type: 'success'
      };
      
      return { ...state, inventory: newInventory, logs: [successLog, ...state.logs] };
    }
    
    case 'MARK_STATUS': {
      const { itemId, newStatus } = action.payload;
      const item = state.inventory.find(i => i.id === itemId);
      
      if (!item) return state;

      const newInventory = state.inventory.map(i => 
        i.id === itemId ? { ...i, status: newStatus } : i
      );
      
      let newRequests = [...state.requests];
      let logsToAdd = [];

      if (newStatus === 'Spoiled' || newStatus === 'Discarded') {
        newRequests = state.requests.map(req => {
          if (req.itemId === itemId && (req.status === 'Approved' || req.status === 'Pending')) {
            logsToAdd.push({
              id: uuidv4(),
              timestamp: Date.now(),
              message: `Ghost Approval Averted: Request ${req.id} by ${req.requester} transitioned to Void because ${item.name} became ${newStatus}.`,
              type: 'warning'
            });
            return { ...req, status: 'Void' };
          }
          return req;
        });
      }

      logsToAdd.push({
        id: uuidv4(),
        timestamp: Date.now(),
        message: `${item.name} (${item.owner}'s) marked as ${newStatus}.`,
        type: 'info'
      });

      return { 
        ...state, 
        inventory: newInventory, 
        requests: newRequests, 
        logs: [...logsToAdd.reverse(), ...state.logs] 
      };
    }

    case 'RECONCILE_INVENTORY': {
      const { itemId, actualQuantity, user } = action.payload;
      const item = state.inventory.find(i => i.id === itemId);
      
      if (!item) return state;

      const newInventory = state.inventory.map(i => 
        i.id === itemId ? { ...i, quantity: actualQuantity } : i
      );
      
      const log = {
        id: uuidv4(),
        timestamp: Date.now(),
        message: `Discrepancy Correction by ${user}: ${item.name} (${item.owner}'s) quantity updated from ${item.quantity} to ${actualQuantity}.`,
        type: 'warning'
      };

      return { ...state, inventory: newInventory, logs: [log, ...state.logs] };
    }

    case 'ADD_LOG': {
      return { ...state, logs: [{ id: uuidv4(), timestamp: Date.now(), message: action.payload.message, type: action.payload.type || 'info' }, ...state.logs] };
    }

    case 'CREATE_REQUEST': {
      const { itemId, requester } = action.payload;
      const newReq = { id: `req-${uuidv4().slice(0,6)}`, itemId, requester, status: 'Pending' };
      const item = state.inventory.find(i => i.id === itemId);
      
      return {
        ...state,
        requests: [...state.requests, newReq],
        logs: [{ id: uuidv4(), timestamp: Date.now(), message: `${requester} requested ${item.name} (${item.owner}'s).`, type: 'info' }, ...state.logs]
      };
    }

    case 'APPROVE_REQUEST': {
      const { requestId } = action.payload;
      const newRequests = state.requests.map(req => 
        req.id === requestId ? { ...req, status: 'Approved' } : req
      );
      const req = state.requests.find(r => r.id === requestId);
      const item = state.inventory.find(i => i.id === req.itemId);

      return {
        ...state,
        requests: newRequests,
        logs: [{ id: uuidv4(), timestamp: Date.now(), message: `Request ${requestId} approved for ${item.name} (${item.owner}'s).`, type: 'success' }, ...state.logs]
      };
    }

    default:
      return state;
  }
}
