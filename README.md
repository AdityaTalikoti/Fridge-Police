# FridgePolice 🛡️🍔

**FridgePolice** is a roommate food-governance web app prototype built with React. The primary goal of this application is to demonstrate robust state management and defensive programming by addressing four specific, real-world "disaster scenarios" involving distributed state.

## 🌟 Key Features & Disaster Scenarios Solved

### 1. The "Hungry-Hungry-Roommate" Race Condition
*   **The Conflict:** An item has 1 unit remaining. Two users attempt to click "Consume" at nearly the same time.
*   **The Solution:** Implements a strict transactional check within the reducer. By simulating network latency, we ensure that if two actions fire simultaneously, the second one is reliably rejected by the state manager with a "Quantity Insufficient" error after the first settles.

### 2. The "Ghost Approval" (Stale State)
*   **The Conflict:** Roommate A is approved to eat a steak, but forgets. Days later, the steak is marked "Spoiled."
*   **The Solution:** The state manager performs dependency checks. If an item transitions to a `Spoiled` or `Discarded` status, any `Pending` or `Approved` requests linked to that specific item are automatically transitioned to a `Void` status, averting ghost approvals.

### 3. The "Ketchup Paradox" (Namespace Collisions)
*   **The Conflict:** Two identical "Heinz Ketchup" bottles belong to different roommates.
*   **The Solution:** Abandons string-based keys for Inventory items. The system leverages strictly generated UUIDs. The interface clearly distinguishes identical items by their Owner and UUID, ensuring that you cannot accidentally consume the wrong person's ketchup.

### 4. The "Lying Fridge" (Manual Reconciliation)
*   **The Conflict:** The application says there are 4 eggs, but the physical fridge has 0.
*   **The Solution:** Avoids standard "overwrite" functionality in favor of a strict Audit capability. Updating the count through this avenue dispatches a specific Reconcile event, logging it formally as a "Discrepancy Correction" to maintain an accurate audit trail of *who* corrected it and *why*.

## 🛠️ Technology Stack
*   **Frontend Framework:** React (via Vite)
*   **State Management:** Built-in `useReducer` and Context (mocking a robust backend state machine)
*   **Styling:** Vanilla CSS (Modern aesthetic with CSS variables and custom animations)
*   **Icons:** Lucide-React

## 🚀 Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed on your machine.

### Installation

1. Clone this repository (or navigate to the directory):
   ```bash
   git clone https://github.com/AdityaTalikoti/Fridge-Police.git
   cd Fridge-Police
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Open your browser and navigate to `http://localhost:5173/`

## 📖 Documentation
Detailed justifications of the architectural decisions (such as choosing Reducer patterns over Redux or Context, handling UUIDs, and the transaction resolution mechanism) can be found in the [Changes.md](./Changes.md) file.
