# FridgePolice Architectural Decisions

## Overview
This document outlines the architectural decisions made in the development of the FridgePolice prototype, specifically addressing the four required "disaster scenarios."

## 1. State Management Pattern
**Choice:** `useReducer` combined with `useState` for component-level ephemeral state.

**Justification:** 
We chose the Reducer pattern (`useReducer`) because managing complex, inter-dependent state transitions (like voiding requests when an item spoils) becomes messy and bug-prone with multiple `useState` hooks. The reducer acts as a single source of truth and a mock "backend API", allowing us to encapsulate all business logic (validation, transaction checks, and side effects like logging) in one testable function (`src/reducer.js`). This avoids unnecessary Redux boilerplate while providing the robustness needed for complex state interactions.

## 2. Conflict Resolution (Scenario 1: Race Condition)
**The Problem:** Two users clicking "Consume" simultaneously on an item with 1 quantity.
**The Solution:**
We separated the **initiation** of an action from its **commitment**. 
1. When a user clicks "Consume", the component initiates the action and visually locks the button (using `useState` to set `processingItems`).
2. We simulate a 1.5-second network latency using `await new Promise(resolve => setTimeout(resolve, 1500))`. Crucially, this delay happens *before* the action reaches the reducer.
3. If two users click simultaneously (or from two different browser windows in a real app), both requests enter the "pipeline".
4. The first request resolves, reaches the reducer, and successfully decrements the quantity to 0.
5. When the second request resolves and reaches the reducer, the reducer performs a strict transaction check: `if (item.quantity < 1) return error`. It rejects the request and logs an error. This perfectly mimics a backend atomic transaction.

## 3. Stale State Handling (Scenario 2: Ghost Approval)
**The Problem:** An approved request becomes invalid if the underlying item is spoiled or discarded.
**The Solution:**
In our reducer, the `MARK_STATUS` action doesn't just update the item. It performs a dependency check. If an item transitions to `Spoiled` or `Discarded`, the reducer iterates over the `requests` array. Any `Pending` or `Approved` requests linked to that specific `itemId` are automatically transitioned to `Void`, and a "Ghost Approval Averted" warning is logged to the Event Feed.

## 4. Data Integrity (Scenario 3: Ketchup Paradox)
**The Problem:** Distinguishing between identically named items (Namespace collisions).
**The Solution:**
We abandoned string-based keys and implemented UUIDs (Universally Unique Identifiers) using the `uuid` package. 
*   **Backend Level:** Every inventory item is assigned a `uuid` upon creation (e.g., `uuid-ketchup-1`, `uuid-ketchup-2`). Requests reference items strictly by this `itemId`.
*   **UI Level:** The Dashboard explicitly displays the `owner` alongside the `name` (e.g., "Heinz Ketchup (Alice's)"), and shows the ID explicitly. All actions (Consume, Request, etc.) pass the UUID, making it impossible to accidentally consume Bob's ketchup instead of Alice's.

## 5. Audit Logging (Scenario 4: Lying Fridge)
**The Problem:** Manual reconciliation is needed when the physical world differs from the app.
**The Solution:**
Instead of a simple editable "Quantity" field, we implemented an explicit "Audit" function. When a user updates the quantity via this input, it dispatches a `RECONCILE_INVENTORY` action. Unlike standard consumption, this action logs a "Discrepancy Correction" event, explicitly stating the old quantity, the new quantity, and the user who made the correction. This maintains a strict audit trail, preventing users from hiding consumption by simply editing the numbers.
