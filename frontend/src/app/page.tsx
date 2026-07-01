"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";
import { 
  Plus, 
  Users, 
  Trash2, 
  Lock, 
  Globe, 
  ArrowRight, 
  UserPlus, 
  Mail, 
  FolderPlus,
  CircleAlert,
  Loader2
} from "lucide-react";

interface User {
  id: string;
  name: string;
  email: string;
}

interface Board {
  id: string;
  name: string;
  privacy: string;
  url: string;
  users: User[];
  _count: {
    lists: number;
  };
}

export default function Dashboard() {
  const router = useRouter();
  
  // Data State
  const [boards, setBoards] = useState<Board[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  
  // Load State
  const [loadingBoards, setLoadingBoards] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);
  
  // Modals & Action State
  const [isBoardModalOpen, setIsBoardModalOpen] = useState(false);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  
  // Forms State
  const [newBoardName, setNewBoardName] = useState("");
  const [newBoardPrivacy, setNewBoardPrivacy] = useState<"PUBLIC" | "PRIVATE">("PUBLIC");
  const [newUserName, setNewUserName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [submittingBoard, setSubmittingBoard] = useState(false);
  const [submittingUser, setSubmittingUser] = useState(false);
  
  // Toast notifications
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Auto-hide toast
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

  // Fetch initial data
  const fetchBoards = async () => {
    try {
      setLoadingBoards(true);
      const res = await fetch(`${API_BASE}/api/boards`);
      const data = await res.json();
      if (res.ok) {
        setBoards(data);
      } else {
        showToast(data.error || "Failed to load boards", "error");
      }
    } catch (err) {
      showToast("Network error loading boards", "error");
    } finally {
      setLoadingBoards(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const res = await fetch(`${API_BASE}/api/users`);
      const data = await res.json();
      if (res.ok) {
        setUsers(data);
      } else {
        showToast(data.error || "Failed to load users", "error");
      }
    } catch (err) {
      showToast("Network error loading users", "error");
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchBoards();
    fetchUsers();
  }, []);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
  };

  // Handlers
  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBoardName.trim()) return;

    try {
      setSubmittingBoard(true);
      const res = await fetch(`${API_BASE}/api/boards`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBoardName,
          privacy: newBoardPrivacy,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        showToast(`Board "${data.name}" created successfully!`, "success");
        setNewBoardName("");
        setNewBoardPrivacy("PUBLIC");
        setIsBoardModalOpen(false);
        fetchBoards();
      } else {
        showToast(data.error || "Failed to create board", "error");
      }
    } catch (err) {
      showToast("Network error creating board", "error");
    } finally {
      setSubmittingBoard(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;

    try {
      setSubmittingUser(true);
      const res = await fetch(`${API_BASE}/api/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUserName,
          email: newUserEmail,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        showToast(`User "${data.name}" registered successfully!`, "success");
        setNewUserName("");
        setNewUserEmail("");
        setIsUserModalOpen(false);
        fetchUsers();
      } else {
        showToast(data.error || "Failed to register user", "error");
      }
    } catch (err) {
      showToast("Network error registering user", "error");
    } finally {
      setSubmittingUser(false);
    }
  };

  const handleDeleteBoard = async (e: React.MouseEvent, boardId: string, boardName: string) => {
    e.stopPropagation(); // prevent navigation to board
    e.preventDefault();

    if (!confirm(`Are you sure you want to delete "${boardName}"? This will permanently delete all lists and cards inside it.`)) {
      return;
    }

    try {
      const res = await fetch(`${API_BASE}/api/boards/${boardId}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (res.ok) {
        showToast(`Board "${boardName}" deleted successfully.`, "success");
        fetchBoards();
      } else {
        showToast(data.error || "Failed to delete board", "error");
      }
    } catch (err) {
      showToast("Network error deleting board", "error");
    }
  };

  return (
    <div className="container">
      <div className={styles.dashboard}>
        
        {/* Banner Section */}
        <div className={styles.welcomeSection}>
          <h1>Workspace Dashboard</h1>
          <p>Collaborate, manage workflows, and track sub-projects with beautiful visual boards.</p>
        </div>

        {/* Layout */}
        <div className={styles.contentLayout}>
          
          {/* Main Boards Section */}
          <div>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Your Boards</h2>
              <button 
                onClick={() => setIsBoardModalOpen(true)}
                className="btn btn-primary"
              >
                <Plus size={16} /> New Board
              </button>
            </div>

            {loadingBoards ? (
              <div style={{ display: "flex", justifyContent: "center", padding: "4rem" }}>
                <Loader2 className="animate-spin" size={32} style={{ color: "var(--primary)" }} />
              </div>
            ) : boards.length === 0 ? (
              <div className={styles.noBoards}>
                <FolderPlus size={48} className={styles.emptyIcon} />
                <h3>No Boards Found</h3>
                <p>Create your first project management board to get started.</p>
                <button 
                  onClick={() => setIsBoardModalOpen(true)}
                  className="btn btn-secondary"
                  style={{ marginTop: "0.5rem" }}
                >
                  Create Board
                </button>
              </div>
            ) : (
              <div className={styles.boardsGrid}>
                {boards.map((board) => (
                  <div 
                    key={board.id}
                    onClick={() => router.push(`/boards/${board.id}`)}
                    className={`glass-card ${styles.boardCard}`}
                  >
                    <div className={styles.boardHeader}>
                      <span className={styles.boardName}>{board.name}</span>
                      <span className={`badge ${board.privacy === "PUBLIC" ? "badge-public" : "badge-private"}`}>
                        {board.privacy === "PUBLIC" ? <Globe size={10} style={{ marginRight: '3px' }} /> : <Lock size={10} style={{ marginRight: '3px' }} />}
                        {board.privacy}
                      </span>
                    </div>

                    <div className={styles.boardFooter}>
                      <span className={styles.memberCount}>
                        <Users size={14} />
                        {board.users.length} {board.users.length === 1 ? "member" : "members"}
                      </span>
                      <div style={{ display: "flex", gap: "0.5rem" }}>
                        <button
                          onClick={(e) => handleDeleteBoard(e, board.id, board.name)}
                          className={`btn-icon ${styles.deleteButton}`}
                          title="Delete Board"
                        >
                          <Trash2 size={16} />
                        </button>
                        <span className="btn-icon" style={{ color: "var(--primary)" }}>
                          <ArrowRight size={16} />
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sidebar Users Section */}
          <div className={styles.userSidebar}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>Users</h2>
              <button 
                onClick={() => setIsUserModalOpen(true)}
                className="btn btn-secondary"
                style={{ padding: "0.5rem 0.75rem" }}
              >
                <UserPlus size={16} /> Add User
              </button>
            </div>

            {loadingUsers ? (
              <div style={{ display: "flex", justifyContent: "center", padding: "2rem" }}>
                <Loader2 className="animate-spin" size={24} style={{ color: "var(--primary)" }} />
              </div>
            ) : users.length === 0 ? (
              <div className={styles.noUsers}>
                <Users size={32} className={styles.emptyIcon} />
                <h3>No Registered Users</h3>
                <p>Register new users to assign them to boards and cards.</p>
              </div>
            ) : (
              <div className={styles.userList}>
                {users.map((user) => {
                  const initials = user.name
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase();
                  return (
                    <div key={user.id} className={styles.userCard}>
                      <div className="avatar-circle">{initials}</div>
                      <div className={styles.userInfo}>
                        <span className={styles.userName}>{user.name}</span>
                        <span className={styles.userEmail}>{user.email}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Board Creation Modal */}
        {isBoardModalOpen && (
          <div className="modal-overlay" onClick={() => setIsBoardModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Create Board</h3>
                <button className="modal-close" onClick={() => setIsBoardModalOpen(false)}>×</button>
              </div>
              <form onSubmit={handleCreateBoard}>
                <div className="form-group">
                  <label className="form-label" htmlFor="boardName">Board Name</label>
                  <input
                    id="boardName"
                    type="text"
                    required
                    placeholder="e.g. Website Overhaul"
                    className="form-input"
                    value={newBoardName}
                    onChange={(e) => setNewBoardName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="boardPrivacy">Privacy Status</label>
                  <select
                    id="boardPrivacy"
                    className="form-select"
                    value={newBoardPrivacy}
                    onChange={(e) => setNewBoardPrivacy(e.target.value as any)}
                  >
                    <option value="PUBLIC">Public (Default)</option>
                    <option value="PRIVATE">Private</option>
                  </select>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setIsBoardModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={submittingBoard} 
                    className="btn btn-primary"
                  >
                    {submittingBoard ? "Creating..." : "Create Board"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* User Creation Modal */}
        {isUserModalOpen && (
          <div className="modal-overlay" onClick={() => setIsUserModalOpen(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">Register User</h3>
                <button className="modal-close" onClick={() => setIsUserModalOpen(false)}>×</button>
              </div>
              <form onSubmit={handleCreateUser}>
                <div className="form-group">
                  <label className="form-label" htmlFor="userName">Full Name</label>
                  <input
                    id="userName"
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    className="form-input"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="userEmail">Email Address</label>
                  <input
                    id="userEmail"
                    type="email"
                    required
                    placeholder="e.g. john@example.com"
                    className="form-input"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                  />
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn btn-secondary" 
                    onClick={() => setIsUserModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={submittingUser} 
                    className="btn btn-primary"
                  >
                    {submittingUser ? "Registering..." : "Register User"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Toast Notifications */}
        {toast && (
          <div className="toast-container">
            <div className="toast">
              {toast.type === "error" ? (
                <CircleAlert size={18} style={{ color: "var(--danger)" }} />
              ) : (
                <UserPlus size={18} style={{ color: "var(--success)" }} />
              )}
              <span>{toast.message}</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
