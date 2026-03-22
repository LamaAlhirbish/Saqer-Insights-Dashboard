import { useState, useEffect, useCallback } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import {
  Users,
  Plus,
  Pencil,
  UserX,
  UserCheck,
  Shield,
  ShieldCheck,
  X,
  Eye,
  EyeOff,
  Search,
  Star,
} from "lucide-react";

interface TeamOption {
  id: number;
  name: string;
}

interface TeamAccess {
  teamId: number;
  teamName: string;
  teamRole: "member" | "manager";
}

interface UserRow {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: string;
  isAdmin: boolean;
  canManageUsers: boolean;
  isActive: boolean;
  createdAt: string;
  teams: TeamAccess[];
}

type TeamLevel = "none" | "member" | "manager";

interface FormState {
  fullName: string;
  email: string;
  password: string;
  isAdmin: boolean;
  canManageUsers: boolean;
  teamAccess: { teamId: number; role: TeamLevel }[];
}

const emptyForm = (): FormState => ({
  fullName: "",
  email: "",
  password: "",
  isAdmin: false,
  canManageUsers: false,
  teamAccess: [],
});

function validateEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function UserManagement() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchUsers = useCallback(async () => {
    try {
      const r = await fetch("/api/users");
      if (r.ok) setUsers(await r.json());
    } catch { }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!user || (!user.isAdmin && !user.canManageUsers)) {
      setLocation("/");
      return;
    }
    fetchUsers();
    fetch("/api/teams")
      .then((r) => r.json())
      .then((data) => { if (Array.isArray(data)) setTeams(data); })
      .catch(() => { });
  }, [user, fetchUsers, setLocation]);

  const getTeamLevel = (teamId: number): TeamLevel => {
    const entry = form.teamAccess.find((a) => a.teamId === teamId);
    return entry ? (entry.role as TeamLevel) : "none";
  };

  const setTeamLevel = (teamId: number, level: TeamLevel) => {
    setForm((prev) => {
      const filtered = prev.teamAccess.filter((a) => a.teamId !== teamId);
      if (level === "none") return { ...prev, teamAccess: filtered };
      return { ...prev, teamAccess: [...filtered, { teamId, role: level }] };
    });
  };

  const selectAllTeams = () => {
    setForm((prev) => ({
      ...prev,
      teamAccess: teams.map((t) => {
        const existing = prev.teamAccess.find((a) => a.teamId === t.id);
        return { teamId: t.id, role: existing?.role || "member" };
      }),
    }));
  };

  const deselectAllTeams = () => {
    setForm((prev) => ({ ...prev, teamAccess: [] }));
  };

  const allSelected = teams.length > 0 && teams.every((t) => getTeamLevel(t.id) !== "none");

  const openCreate = () => {
    setEditingUser(null);
    setForm(emptyForm());
    setError("");
    setEmailError("");
    setShowPassword(false);
    setShowModal(true);
  };

  const openEdit = (u: UserRow) => {
    setEditingUser(u);
    setForm({
      fullName: u.fullName || "",
      email: u.email,
      password: "",
      isAdmin: u.isAdmin,
      canManageUsers: u.canManageUsers,
      teamAccess: u.teams.map((t) => ({ teamId: t.teamId, role: t.teamRole as TeamLevel })),
    });
    setError("");
    setEmailError("");
    setShowPassword(false);
    setShowModal(true);
  };

  const handleEmailChange = (val: string) => {
    setForm((p) => ({ ...p, email: val }));
    if (val && !validateEmail(val)) {
      setEmailError("Email must include @ and a valid domain (e.g. user@company.com)");
    } else {
      setEmailError("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!validateEmail(form.email)) {
      setEmailError("Email must include @ and a valid domain (e.g. user@company.com)");
      return;
    }

    setSaving(true);

    try {
      const body = {
        fullName: form.fullName,
        email: form.email,
        isAdmin: form.isAdmin,
        canManageUsers: form.canManageUsers,
        teamAccess: form.teamAccess.filter((a) => a.role !== "none"),
        ...(form.password ? { password: form.password } : {}),
      };

      const url = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
      const method = editingUser ? "PUT" : "POST";

      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await r.json();
      if (!r.ok) {
        setError(data.error || "Failed to save user");
        setSaving(false);
        return;
      }

      showToast(editingUser ? "User updated successfully" : "User created successfully");
      setShowModal(false);
      fetchUsers();
    } catch {
      setError("Network error, please try again");
    }
    setSaving(false);
  };

  const toggleActive = async (u: UserRow) => {
    if (!u.isActive) {
      const r = await fetch(`/api/users/${u.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true }),
      });
      if (r.ok) { showToast("User activated"); fetchUsers(); }
    } else {
      const r = await fetch(`/api/users/${u.id}`, { method: "DELETE" });
      if (r.ok) { showToast("User deactivated"); fetchUsers(); }
      else {
        const data = await r.json();
        showToast(data.error || "Failed to deactivate", "error");
      }
    }
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    return !q || u.fullName?.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  if (!user || (!user.isAdmin && !user.canManageUsers)) return null;

  return (
    <AppLayout hideFilters>
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl text-sm font-medium flex items-center gap-2 transition-all ${
          toast.type === "success" ? "bg-brand-green/90 text-white" : "bg-destructive/90 text-white"
        }`}>
          {toast.type === "success" ? <UserCheck className="w-4 h-4" /> : <X className="w-4 h-4" />}
          {toast.msg}
        </div>
      )}

      <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
        <div>
          <h2 className="text-2xl font-display font-bold text-foreground flex items-center gap-2">
            <Users className="w-6 h-6 text-primary" />
            User Management
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Manage users, team access, and system permissions</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" />
          New User
        </button>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="p-4 border-b border-border flex items-center gap-3">
          <Search className="w-4 h-4 text-muted-foreground shrink-0" />
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
          <span className="text-xs text-muted-foreground">{filtered.length} user{filtered.length !== 1 ? "s" : ""}</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-muted-foreground text-sm">Loading users…</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground text-sm">No users found</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">User</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden lg:table-cell">Team Access</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Permissions</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Status</th>
                  <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/20 transition-colors group">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center shrink-0 text-primary font-bold text-sm">
                          {(u.fullName || u.email).charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">{u.fullName || u.email}</p>
                          <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 hidden lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {u.teams.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">No access</span>
                        ) : u.teams.map((t) => (
                          <span
                            key={t.teamId}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border ${
                              t.teamRole === "manager"
                                ? "bg-brand-yellow/10 text-brand-orange border-brand-yellow/20"
                                : "bg-primary/10 text-primary border-primary/20"
                            }`}
                          >
                            {t.teamRole === "manager" && <Star className="w-2.5 h-2.5" />}
                            {t.teamName}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4 hidden sm:table-cell">
                      <div className="flex items-center gap-2 flex-wrap">
                        {u.isAdmin && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-brand-yellow/10 text-brand-orange border border-brand-yellow/20">
                            <ShieldCheck className="w-3 h-3" /> Admin
                          </span>
                        )}
                        {u.canManageUsers && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-brand-purple-light/10 text-brand-purple-light border border-brand-purple-light/20">
                            <Shield className="w-3 h-3" /> User Mgr
                          </span>
                        )}
                        {!u.isAdmin && !u.canManageUsers && (
                          <span className="text-xs text-muted-foreground">Standard</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                        u.isActive
                          ? "bg-brand-green/10 text-brand-green border border-brand-green/20"
                          : "bg-muted text-muted-foreground border border-border"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.isActive ? "bg-brand-green" : "bg-muted-foreground"}`} />
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEdit(u)}
                          title="Edit user"
                          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => toggleActive(u)}
                          title={u.isActive ? "Deactivate" : "Activate"}
                          className={`p-1.5 rounded-lg transition-colors ${
                            u.isActive
                              ? "hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                              : "hover:bg-brand-green/10 text-muted-foreground hover:text-brand-green"
                          }`}
                        >
                          {u.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h3 className="text-base font-display font-bold text-foreground">
                {editingUser ? "Edit User" : "Create New User"}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">Full Name *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="e.g. Sarah Al-Dosari"
                  className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">Email *</label>
                <input
                  required
                  type="text"
                  value={form.email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="user@company.com"
                  disabled={!!editingUser}
                  className={`w-full bg-background border rounded-xl px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                    emailError ? "border-destructive focus:border-destructive focus:ring-destructive" : "border-border focus:border-primary focus:ring-primary"
                  }`}
                />
                {emailError && (
                  <p className="mt-1.5 text-xs text-destructive flex items-center gap-1">
                    <X className="w-3 h-3" /> {emailError}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wider">
                  {editingUser ? "New Password (leave blank to keep current)" : "Password *"}
                </label>
                <div className="relative">
                  <input
                    required={!editingUser}
                    type={showPassword ? "text" : "password"}
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    placeholder={editingUser ? "Leave blank to keep current password" : "Minimum 8 characters"}
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 pr-10 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Team Access</label>
                  <button
                    type="button"
                    onClick={allSelected ? deselectAllTeams : selectAllTeams}
                    className="text-xs font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    {allSelected ? "Deselect All" : "Select All"}
                  </button>
                </div>
                <div className="space-y-2">
                  {teams.map((t) => {
                    const level = getTeamLevel(t.id);
                    return (
                      <div key={t.id} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-background/50">
                        <div className="flex-1 text-sm font-medium text-foreground">{t.name}</div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setTeamLevel(t.id, "none")}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                              level === "none"
                                ? "bg-muted border-border text-foreground"
                                : "bg-transparent border-transparent text-muted-foreground hover:bg-muted/50"
                            }`}
                          >
                            None
                          </button>
                          <button
                            type="button"
                            onClick={() => setTeamLevel(t.id, "member")}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                              level === "member"
                                ? "bg-primary/15 border-primary/40 text-primary"
                                : "bg-transparent border-transparent text-muted-foreground hover:bg-muted/50"
                            }`}
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setTeamLevel(t.id, "manager")}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all flex items-center gap-1 ${
                              level === "manager"
                                ? "bg-brand-yellow/15 border-brand-yellow/40 text-brand-orange"
                                : "bg-transparent border-transparent text-muted-foreground hover:bg-muted/50"
                            }`}
                          >
                            <Star className="w-3 h-3" />
                            Manager
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  <span className="text-primary font-medium">View</span> — can see team data.{" "}
                  <span className="text-brand-orange font-medium">Manager</span> — has elevated privileges for that team.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">System Permissions</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-brand-yellow/30 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={form.isAdmin}
                      onChange={(e) => setForm((p) => ({ ...p, isAdmin: e.target.checked }))}
                      className="w-4 h-4 accent-brand-yellow rounded shrink-0"
                    />
                    <div>
                      <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-brand-orange" />
                        System Administrator
                      </div>
                      <div className="text-xs text-muted-foreground">Full access to all teams, data, and settings</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 rounded-xl border border-border hover:border-brand-purple-light/30 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={form.canManageUsers}
                      onChange={(e) => setForm((p) => ({ ...p, canManageUsers: e.target.checked }))}
                      className="w-4 h-4 accent-brand-purple-light rounded shrink-0"
                    />
                    <div>
                      <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-brand-purple-light" />
                        User Manager
                      </div>
                      <div className="text-xs text-muted-foreground">Can create, edit, and deactivate user accounts</div>
                    </div>
                  </label>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 px-3 py-2.5 bg-destructive/10 border border-destructive/20 rounded-xl text-sm text-destructive">
                  <X className="w-4 h-4 shrink-0" />
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2.5 border border-border rounded-xl text-sm font-semibold text-muted-foreground hover:text-foreground hover:border-muted-foreground/40 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !!emailError}
                  className="flex-1 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {saving ? "Saving…" : editingUser ? "Save Changes" : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
