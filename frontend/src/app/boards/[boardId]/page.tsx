"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./board.module.css";
import {
  Globe,
  Lock,
  Plus,
  Trash2,
  UserPlus,
  Users,
  Copy,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ArrowRight,
  Edit2,
  FileText,
  UserCheck,
  UserX,
  X,
  Loader2,
  ArrowLeftRight,
  CircleAlert,
  Info
} from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface Card {
  id: string;
  name: string;
  description: string;
  listId: string;
  assignedUserId: string | null;
  assignedUser: User | null;
  position: number;
}

interface BoardList {
  id: string;
  name: string;
  position: number;
  cards: Card[];
}

interface Board {
  id: string;
  name: string;
  privacy: string;
  url: string;
  users: User[];
  lists: BoardList[];
}

interface PageProps {
  params: Promise<{ boardId: string }>;
}

export default function BoardDetail({ params }: PageProps) {
  const router = useRouter();
  const { boardId } = use(params);

  // States
  const [board, setBoard] = useState<Board | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Create Form States
  const [newListName, setNewListName] = useState("");
  const [newCardNames, setNewCardNames] = useState<{ [listId: string]: string }>({});
  const [selectedAddUserId, setSelectedAddUserId] = useState("");

  // Modal Editing State
  const [activeCard, setActiveCard] = useState<Card | null>(null);
  const [editCardName, setEditCardName] = useState("");
  const [editCardDesc, setEditCardDesc] = useState("");
  const [editCardListId, setEditCardListId] = useState("");
  const [editCardAssigneeId, setEditCardAssigneeId] = useState("");
  const [savingCard, setSavingCard] = useState(false);

  // Notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Auto-hide toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
  };

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

  // Fetch Board details
  const fetchBoard = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/boards/${boardId}`);
      const data = await res.json();
      if (res.ok) {
        setBoard(data);
      } else {
        showToast(data.error || "Failed to load board details", "error");
        if (res.status === 404) {
          router.push("/");
        }
      }
    } catch (err) {
      showToast("Network error loading board details", "error");
    }
  };

  // Fetch all users to support member additions
  const fetchAllUsers = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/users`);
      const data = await res.json();
      if (res.ok) {
        setAllUsers(data);
      }
    } catch (err) {
      // Failed silently
    }
  };

  useEffect(() => {
    if (boardId) {
      setLoading(true);
      Promise.all([fetchBoard(), fetchAllUsers()]).finally(() => setLoading(false));
    }
  }, [boardId]);

  // Handlers
  const handleRenameBoard = async (newName: string) => {
    if (!newName.trim() || newName === board?.name) return;
    try {
      const res = await fetch(`${API_BASE}/api/boards/${boardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName }),
      });
      const data = await res.json();
      if (res.ok) {
        setBoard((prev) => (prev ? { ...prev, name: data.name } : null));
        showToast("Board renamed successfully", "success");
      } else {
        showToast(data.error || "Failed to rename board", "error");
      }
    } catch (err) {
      showToast("Network error renaming board", "error");
    }
  };

  const handleTogglePrivacy = async () => {
    if (!board) return;
    const targetPrivacy = board.privacy === "PUBLIC" ? "PRIVATE" : "PUBLIC";
    try {
      const res = await fetch(`${API_BASE}/api/boards/${boardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ privacy: targetPrivacy }),
      });
      const data = await res.json();
      if (res.ok) {
        setBoard((prev) => (prev ? { ...prev, privacy: data.privacy } : null));
        showToast(`Privacy changed to ${data.privacy}`, "success");
      } else {
        showToast(data.error || "Failed to update privacy", "error");
      }
    } catch (err) {
      showToast("Network error updating privacy", "error");
    }
  };

  const handleAddMember = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const userId = e.target.value;
    if (!userId || !board) return;

    try {
      const res = await fetch(`${API_BASE}/api/boards/${boardId}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (res.ok) {
        showToast("Member added to board!", "success");
        setSelectedAddUserId("");
        fetchBoard(); // Reload board members
      } else {
        showToast(data.error || "Failed to add member", "error");
      }
    } catch (err) {
      showToast("Network error adding member", "error");
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/lists`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newListName, boardId }),
      });
      const data = await res.json();
      if (res.ok) {
        setNewListName("");
        showToast(`List "${data.name}" added`, "success");
        fetchBoard();
      } else {
        showToast(data.error || "Failed to add list", "error");
      }
    } catch (err) {
      showToast("Network error creating list", "error");
    }
  };

  const handleRenameList = async (listId: string, name: string) => {
    if (!name.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/api/lists/${listId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        fetchBoard();
      }
    } catch (err) {
      // Failed silently
    }
  };

  const handleDeleteList = async (listId: string, name: string) => {
    if (!confirm(`Delete list "${name}"? This deletes all cards inside it.`)) return;

    try {
      const res = await fetch(`${API_BASE}/api/lists/${listId}`, { method: "DELETE" });
      if (res.ok) {
        showToast("List deleted", "success");
        fetchBoard();
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to delete list", "error");
      }
    } catch (err) {
      showToast("Network error deleting list", "error");
    }
  };

  const handleCreateCard = async (e: React.FormEvent, listId: string) => {
    e.preventDefault();
    const cardName = newCardNames[listId];
    if (!cardName || !cardName.trim()) return;

    try {
      const res = await fetch(`${API_BASE}/api/cards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: cardName, listId }),
      });
      const data = await res.json();
      if (res.ok) {
        setNewCardNames((prev) => ({ ...prev, [listId]: "" }));
        showToast(`Card "${data.name}" added`, "success");
        fetchBoard();
      } else {
        showToast(data.error || "Failed to create card", "error");
      }
    } catch (err) {
      showToast("Network error creating card", "error");
    }
  };

  // Detailed Modal Card save
  const handleSaveCardDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCard) return;

    try {
      setSavingCard(true);
      const res = await fetch(`${API_BASE}/api/cards/${activeCard.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editCardName,
          description: editCardDesc,
          listId: editCardListId,
          assignedUserId: editCardAssigneeId === "UNASSIGNED" ? null : editCardAssigneeId,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        showToast("Card details updated", "success");
        setActiveCard(null);
        fetchBoard();
      } else {
        showToast(data.error || "Failed to update card", "error");
      }
    } catch (err) {
      showToast("Network error updating card", "error");
    } finally {
      setSavingCard(false);
    }
  };

  const handleDeleteCard = async (cardId: string, name: string) => {
    if (!confirm(`Delete card "${name}"?`)) return;

    try {
      const res = await fetch(`${API_BASE}/api/cards/${cardId}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Card deleted", "success");
        setActiveCard(null);
        fetchBoard();
      } else {
        const data = await res.json();
        showToast(data.error || "Failed to delete card", "error");
      }
    } catch (err) {
      showToast("Network error deleting card", "error");
    }
  };

  // Card list movers
  const moveCardHorizontal = async (cardId: string, currentListId: string, direction: "LEFT" | "RIGHT") => {
    if (!board) return;
    const currentListIndex = board.lists.findIndex((l) => l.id === currentListId);
    let targetListIndex = direction === "LEFT" ? currentListIndex - 1 : currentListIndex + 1;

    if (targetListIndex < 0 || targetListIndex >= board.lists.length) return;

    const targetList = board.lists[targetListIndex];

    try {
      const res = await fetch(`${API_BASE}/api/cards/${cardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listId: targetList.id }),
      });
      if (res.ok) {
        showToast(`Moved card to "${targetList.name}"`, "success");
        fetchBoard();
      }
    } catch (err) {
      // Failed silently
    }
  };

  // Open Card edit modal
  const openCardEditModal = (card: Card) => {
    setActiveCard(card);
    setEditCardName(card.name);
    setEditCardDesc(card.description);
    setEditCardListId(card.listId);
    setEditCardAssigneeId(card.assignedUserId || "UNASSIGNED");
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    showToast("Board link copied to clipboard!", "success");
  };

  // Filter out system users who are already in the board
  const nonBoardUsers = allUsers.filter(
    (user) => !board?.users.some((bu) => bu.id === user.id)
  );

  if (loading) {
    return (
      <div style={{ display: "flex", flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Loader2 className="animate-spin" size={48} style={{ color: "var(--primary)" }} />
      </div>
    );
  }

  if (!board) return null;

  return (
    <div className="container" style={{ display: "flex", flex: 1, flexDirection: "column" }}>
      <div className={styles.boardWrapper}>
        
        {/* Board Details Header */}
        <div className={styles.boardHeader}>
          <div className={styles.boardTitleArea}>
            <input
              type="text"
              className={styles.boardTitleInput}
              value={board.name}
              onChange={(e) => setBoard({ ...board, name: e.target.value })}
              onBlur={(e) => handleRenameBoard(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  (e.target as HTMLInputElement).blur();
                }
              }}
              title="Click to rename board"
            />
            <button
              onClick={handleTogglePrivacy}
              className={`badge ${board.privacy === "PUBLIC" ? "badge-public" : "badge-private"}`}
              style={{ cursor: "pointer", border: "1px solid transparent" }}
              title="Click to toggle privacy"
            >
              {board.privacy === "PUBLIC" ? <Globe size={11} style={{ marginRight: '3px' }} /> : <Lock size={11} style={{ marginRight: '3px' }} />}
              {board.privacy}
            </button>
          </div>

          <div className={styles.boardActions}>
            {/* Members row */}
            <div className={styles.membersSection}>
              <span style={{ fontSize: "0.875rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "0.25rem" }}>
                <Users size={16} /> Board Members:
              </span>
              <div className={styles.memberAvatars}>
                {board.users.map((user) => {
                  const initials = user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase();
                  return (
                    <div 
                      key={user.id} 
                      className="avatar-circle" 
                      title={`${user.name} (${user.email})`}
                    >
                      {initials}
                    </div>
                  );
                })}
              </div>

              {/* Add member selector */}
              {nonBoardUsers.length > 0 && (
                <div className={styles.addMemberSelector}>
                  <select
                    className={styles.addMemberSelect}
                    value={selectedAddUserId}
                    onChange={handleAddMember}
                  >
                    <option value="">+ Add Member</option>
                    {nonBoardUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Share / Utility */}
            <button onClick={handleCopyUrl} className="btn btn-secondary btn-sm" style={{ padding: "0.5rem 0.75rem" }}>
              <Copy size={14} /> Link
            </button>
          </div>
        </div>

        {/* Board Columns container */}
        <div className={styles.listsContainer}>
          {board.lists.map((list, index) => (
            <div key={list.id} className={styles.listWrapper}>
              <div className={styles.listHeader}>
                <input
                  type="text"
                  className={styles.listNameInput}
                  value={list.name}
                  onChange={(e) => {
                    const updatedLists = board.lists.map((l) =>
                      l.id === list.id ? { ...l, name: e.target.value } : l
                    );
                    setBoard({ ...board, lists: updatedLists });
                  }}
                  onBlur={(e) => handleRenameList(list.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                />
                
                <button
                  onClick={() => handleDeleteList(list.id, list.name)}
                  className="btn-icon"
                  style={{ color: "var(--text-muted)", padding: "0.25rem" }}
                  title="Delete List"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              {/* Scrollable cards stack */}
              <div className={styles.cardsContainer}>
                {list.cards.map((card) => {
                  const assigneeInitials = card.assignedUser
                    ? card.assignedUser.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .substring(0, 2)
                        .toUpperCase()
                    : "";
                  return (
                    <div
                      key={card.id}
                      onClick={() => openCardEditModal(card)}
                      className={styles.cardItem}
                    >
                      <span className={styles.cardName}>{card.name}</span>
                      {card.description && (
                        <p className={styles.cardDescSnippet}>{card.description}</p>
                      )}
                      
                      <div className={styles.cardFooter}>
                        {/* Assignee badges */}
                        <div className={styles.cardAssignee}>
                          {card.assignedUser ? (
                            <div 
                              className="avatar-circle"
                              style={{ width: "1.5rem", height: "1.5rem", fontSize: "0.625rem" }}
                              title={`Assigned to ${card.assignedUser.name}`}
                            >
                              {assigneeInitials}
                            </div>
                          ) : (
                            <span className={styles.unassignedText}>Unassigned</span>
                          )}
                        </div>

                        {/* Move indicators */}
                        <div className={styles.cardActions} onClick={(e) => e.stopPropagation()}>
                          {index > 0 && (
                            <button
                              onClick={() => moveCardHorizontal(card.id, list.id, "LEFT")}
                              className="btn-icon"
                              style={{ padding: "0.2rem" }}
                              title="Move card left"
                            >
                              <ChevronLeft size={14} />
                            </button>
                          )}
                          {index < board.lists.length - 1 && (
                            <button
                              onClick={() => moveCardHorizontal(card.id, list.id, "RIGHT")}
                              className="btn-icon"
                              style={{ padding: "0.2rem" }}
                              title="Move card right"
                            >
                              <ChevronRight size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Inline card addition */}
              <form onSubmit={(e) => handleCreateCard(e, list.id)} className={styles.addCardForm}>
                <input
                  type="text"
                  placeholder="+ Add Card"
                  className={styles.addCardInput}
                  value={newCardNames[list.id] || ""}
                  onChange={(e) =>
                    setNewCardNames((prev) => ({ ...prev, [list.id]: e.target.value }))
                  }
                />
              </form>
            </div>
          ))}

          {/* Create new list column */}
          <div className={styles.addListCard}>
            <form onSubmit={handleCreateList} style={{ display: "flex", flexDirection: "column", gap: "0.5rem", width: "100%" }}>
              <input
                type="text"
                placeholder="+ Create new column"
                className={styles.addListInput}
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-secondary btn-sm" style={{ alignSelf: "flex-end" }}>
                Add List
              </button>
            </form>
          </div>

        </div>

        {/* Card Detail Edit Modal */}
        {activeCard && (
          <div className="modal-overlay" onClick={() => setActiveCard(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: "600px" }}>
              <div className="modal-header">
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <FileText size={18} style={{ color: "var(--primary)" }} />
                  <h3 className="modal-title">Edit Card Details</h3>
                </div>
                <button className="modal-close" onClick={() => setActiveCard(null)}>×</button>
              </div>

              <form onSubmit={handleSaveCardDetails}>
                <div className="form-group">
                  <label className="form-label" htmlFor="cardNameInput">Card Title</label>
                  <input
                    id="cardNameInput"
                    type="text"
                    required
                    className="form-input"
                    value={editCardName}
                    onChange={(e) => setEditCardName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="cardDescInput">Description</label>
                  <textarea
                    id="cardDescInput"
                    placeholder="Enter card details/notes..."
                    className="form-textarea"
                    value={editCardDesc}
                    onChange={(e) => setEditCardDesc(e.target.value)}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  {/* Assign User selection */}
                  <div className="form-group">
                    <label className="form-label" htmlFor="cardAssigneeSelect">Assign User</label>
                    <select
                      id="cardAssigneeSelect"
                      className="form-select"
                      value={editCardAssigneeId}
                      onChange={(e) => setEditCardAssigneeId(e.target.value)}
                    >
                      <option value="UNASSIGNED">Unassigned (Default)</option>
                      {board.users.map((user) => (
                        <option key={user.id} value={user.id}>
                          {user.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Move list selection */}
                  <div className="form-group">
                    <label className="form-label" htmlFor="cardListSelect">Move to Column</label>
                    <select
                      id="cardListSelect"
                      className="form-select"
                      value={editCardListId}
                      onChange={(e) => setEditCardListId(e.target.value)}
                    >
                      {board.lists.map((list) => (
                        <option key={list.id} value={list.id}>
                          {list.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="modal-footer" style={{ justifyContent: "space-between", alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(activeCard.id, activeCard.name)}
                    className="btn btn-danger"
                    style={{ padding: "0.5rem 1rem" }}
                  >
                    <Trash2 size={16} /> Delete Card
                  </button>

                  <div style={{ display: "flex", gap: "1rem" }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => setActiveCard(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingCard}
                      className="btn btn-primary"
                    >
                      {savingCard ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className="toast-container">
            <div className="toast">
              {toast.type === "error" ? (
                <CircleAlert size={18} style={{ color: "var(--danger)" }} />
              ) : (
                <Info size={18} style={{ color: "var(--success)" }} />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
