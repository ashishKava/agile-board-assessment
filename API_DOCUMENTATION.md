# Agile Board REST API Documentation

This document describes the design and payload schemas for all REST API endpoints implemented in the Agile Board application. All APIs are built as Next.js route handlers under `/api/`.

---

## Base Configuration & Database Setup

- **Database**: SQLite (`prisma/dev.db`)
- **Connection Engine**: Prisma 7 Driver Adapter via `@prisma/adapter-better-sqlite3` and `better-sqlite3`.
- **Validation Rules**:
  - A Card can only be assigned to a user who is a member of the Board.
  - A Card can only be moved to lists within the same Board.
  - Deleting a Board cascades and deletes all its Lists and Cards.
  - Deleting a List cascades and deletes all its Cards.
  - Cards are unassigned (`null`) by default.
  - Boards default to `PUBLIC` privacy.

---

## 1. Users API

### `GET /api/users`
Get all registered users in the system.
- **Response `200 OK`**:
  ```json
  [
    {
      "id": "e44d57c0-d3de-4a92-b430-67a6d893ccf9",
      "name": "Alice Smith",
      "email": "alice@example.com",
      "createdAt": "2026-07-01T17:20:01.000Z"
    }
  ]
  ```

### `POST /api/users`
Register a new user in the system.
- **Request Body**:
  ```json
  {
    "name": "Eve Adams",
    "email": "eve@example.com"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "id": "f290d239-16a7-47b2-8419-db3722b512e0",
    "name": "Eve Adams",
    "email": "eve@example.com",
    "createdAt": "2026-07-01T17:21:40.000Z"
  }
  ```
- **Response `400 Bad Request`**: If name/email are missing, or email already exists.

---

## 2. Boards API

### `GET /api/boards`
Get a list of all boards.
- **Response `200 OK`**:
  ```json
  [
    {
      "id": "a50cbe2f-876a-4934-8c88-2bb1f13b6329",
      "name": "Acme Website Launch",
      "privacy": "PUBLIC",
      "url": "/boards/a50cbe2f-876a-4934-8c88-2bb1f13b6329",
      "createdAt": "2026-07-01T17:20:01.000Z",
      "users": [
        { "id": "e44d57c0-d3de-4a92-b430-67a6d893ccf9", "name": "Alice Smith", "email": "alice@example.com" }
      ],
      "_count": {
        "lists": 3
      }
    }
  ]
  ```

### `POST /api/boards`
Create a new board.
- **Request Body**:
  ```json
  {
    "name": "New Alpha Project",
    "privacy": "PRIVATE" 
  }
  ```
  *(Note: `privacy` is optional and defaults to `"PUBLIC"`)*
- **Response `201 Created`**:
  ```json
  {
    "id": "b90cdeef-176a-4334-bc88-3bb1f13b7320",
    "name": "New Alpha Project",
    "privacy": "PRIVATE",
    "url": "/boards/b90cdeef-176a-4334-bc88-3bb1f13b7320",
    "createdAt": "2026-07-01T17:21:45.000Z"
  }
  ```

### `GET /api/boards/[boardId]`
Fetch complete detail tree of a single board including its lists, sorted cards, and board member users.
- **Response `200 OK`**:
  ```json
  {
    "id": "a50cbe2f-876a-4934-8c88-2bb1f13b6329",
    "name": "Acme Website Launch",
    "privacy": "PUBLIC",
    "url": "/boards/a50cbe2f-876a-4934-8c88-2bb1f13b6329",
    "users": [
      { "id": "e44d57c0-d3de-4a92-b430-67a6d893ccf9", "name": "Alice Smith", "email": "alice@example.com" }
    ],
    "lists": [
      {
        "id": "c1f7b889-10df-4f06-963d-4c3db7391ab1",
        "name": "To Do",
        "position": 0,
        "cards": [
          {
            "id": "d0ef8992-10f8-410a-bd30-47b2ef38cb09",
            "name": "Implement API endpoints",
            "description": "Build Next.js REST API route handlers.",
            "listId": "c1f7b889-10df-4f06-963d-4c3db7391ab1",
            "assignedUserId": null,
            "assignedUser": null,
            "position": 0
          }
        ]
      }
    ]
  }
  ```
- **Response `404 Not Found`**: If board does not exist.

### `PATCH /api/boards/[boardId]`
Update board attributes (e.g. name, privacy status).
- **Request Body**:
  ```json
  {
    "name": "Acme Marketing Launch V2",
    "privacy": "PRIVATE"
  }
  ```
- **Response `200 OK`**: Returns the updated Board object.

### `DELETE /api/boards/[boardId]`
Delete a board. This triggers automatic cascading delete of all its lists and cards in SQLite.
- **Response `200 OK`**:
  ```json
  { "message": "Board and all its lists and cards have been deleted successfully." }
  ```

---

## 3. Board Members API

### `POST /api/boards/[boardId]/users`
Add an existing user as a member of a board.
- **Request Body**:
  ```json
  {
    "userId": "e44d57c0-d3de-4a92-b430-67a6d893ccf9"
  }
  ```
- **Response `200 OK`**: Returns the updated Board object with the user included in the `users` array.
- **Response `400 Bad Request`**: If user is already a member of the board.
- **Response `404 Not Found`**: If board or user does not exist.

---

## 4. BoardLists API

### `POST /api/lists`
Create a new column/list inside a board. The position defaults to the end of the list stack (`list.length`).
- **Request Body**:
  ```json
  {
    "name": "Code Review",
    "boardId": "a50cbe2f-876a-4934-8c88-2bb1f13b6329"
  }
  ```
- **Response `201 Created`**: Returns the new BoardList object.

### `GET /api/lists/[listId]`
Fetch details of a single list (including its cards).
- **Response `200 OK`**: Returns list details.

### `PATCH /api/lists/[listId]`
Update list name or order position index.
- **Request Body**:
  ```json
  {
    "name": "Done / Tested",
    "position": 2
  }
  ```
- **Response `200 OK`**: Returns the updated BoardList.

### `DELETE /api/lists/[listId]`
Delete a list. Automatically deletes all cards belonging to the list.
- **Response `200 OK`**:
  ```json
  { "message": "BoardList and all its cards have been deleted successfully." }
  ```

---

## 5. Cards API

### `POST /api/cards`
Create a new card inside a list. The card is `unassigned` by default, and its position is appended to the bottom of the list.
- **Request Body**:
  ```json
  {
    "name": "Write documentation",
    "description": "Draft Swagger/Markdown files for submission.",
    "listId": "c1f7b889-10df-4f06-963d-4c3db7391ab1"
  }
  ```
- **Response `201 Created`**: Returns the new Card object.

### `GET /api/cards/[cardId]`
Fetch detailed info of a single card.
- **Response `200 OK`**: Returns card object (with `assignedUser` relationship).

### `PATCH /api/cards/[cardId]`
Update card attributes, move cards across lists, or assign/unassign users.
- **Request Body (All fields optional)**:
  ```json
  {
    "name": "Write documentation - Final Draft",
    "description": "Ensure Swagger formatting is validated.",
    "listId": "c1f7b889-10df-4f06-963d-4c3db7391a99",
    "assignedUserId": "e44d57c0-d3de-4a92-b430-67a6d893ccf9",
    "position": 1
  }
  ```
- **Validation Constraints**:
  - **Move Card**: If `listId` is updated, the new list **must** belong to the same Board. Swapping cards to a list in a different board returns `400 Bad Request`.
  - **Assign User**: If `assignedUserId` is not null, the user **must** be a member of the Board. Assigning non-board members returns `400 Bad Request`.
  - **Unassign User**: Pass `"assignedUserId": null` to unassign.
- **Response `200 OK`**: Returns the updated Card object.

### `DELETE /api/cards/[cardId]`
Delete a card.
- **Response `200 OK`**:
  ```json
  { "message": "Card deleted successfully" }
  ```
