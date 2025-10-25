import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { User } from '../types';
import { format, formatDistanceToNow, formatDistanceToNowStrict } from 'date-fns';
import { LogoIcon, WarningIcon, SpinnerIcon, EditIcon, TrashIcon, UserIcon, EmailIcon, PhoneIcon, LockIcon, CloseIcon, AdminIcon, TimeIcon, CogIcon, KeyIcon, PlusIcon, ShieldCheckIcon, ClipboardIcon, ClipboardCheckIcon, ResetIcon, StarIcon, ChevronLeftIcon, ChartBarSquareIcon, ChevronRightIcon, CheckCircleIcon, CubeIcon } from './icons';
import { Modal, ModernInputField } from './ui';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../hooks/useAuth';

type ErrorLogEntry = { error: Error; timestamp: Date };

interface AdminPanelProps {
  onBack: () => void;
  errorLog: ErrorLogEntry[];
  onClearErrorLog: () => void;
}
type SortKey = keyof User | 'analyses_24h' | 'total_analyses';
type SortDirection = 'asc' | 'desc';


// --- Reusable Edit Form ---
const UserEditForm: React.FC<{
    user: User;
    formData: any;
    onFormChange: (data: any) => void;
    onSubmit: (e: React.FormEvent) => void;
    onCancel: () => void;
    actionState: { loading: boolean, error: string | null };
}> = ({ user, formData, onFormChange, onSubmit, onCancel, actionState }) => {
    const tiers: ('free' | 'pro' | 'ultimate')[] = ['free', 'pro', 'ultimate'];
    
    return (
    <form onSubmit={onSubmit} className="p-1 sm:p-4">
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Edit User: <span className="text-brand-accent">{user.name}</span></h3>
        <p className="text-sm text-slate-500 dark:text-brand-text-secondary mb-6">Modify user details below. Leave password blank to keep it unchanged.</p>
        {actionState.error && <p className="text-brand-danger text-sm mb-4 p-2 bg-brand-danger/10 rounded-md">{actionState.error}</p>}
        <div className="space-y-4">
            <ModernInputField id="edit-name" icon={<UserIcon className="w-5 h-5"/>} label="Full Name" type="text" value={formData.name} onChange={e => onFormChange({ ...formData, name: e.target.value })} />
            <ModernInputField id="edit-email" icon={<EmailIcon className="w-5 h-5"/>} label="Email" type="email" value={formData.email} onChange={e => onFormChange({ ...formData, email: e.target.value })} />
            <ModernInputField id="edit-phone" icon={<PhoneIcon className="w-5 h-5"/>} label="Phone" type="tel" value={formData.phone} onChange={e => onFormChange({ ...formData, phone: e.target.value })} />
            <ModernInputField id="edit-password" icon={<LockIcon className="w-5 h-5"/>} label="New Password (optional)" type="password" value={formData.password} onChange={e => onFormChange({ ...formData, password: e.target.value })} />
            
            <div className="flex items-center justify-between bg-slate-100 dark:bg-brand-bg-dark border border-slate-200 dark:border-brand-border rounded-lg p-3">
              <label className="flex items-center gap-3 text-slate-800 dark:text-brand-text text-sm sm:text-base">
                <StarIcon className="w-5 h-5 text-yellow-400"/>
                User Tier
              </label>
              <div className="flex items-center bg-slate-200 dark:bg-brand-bg p-1 rounded-lg">
                {tiers.map(t => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => onFormChange({ ...formData, tier: t })}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all capitalize ${
                      formData.tier === t 
                        ? 'bg-white dark:bg-brand-accent text-slate-900 shadow-sm'
                        : 'text-slate-600 dark:text-brand-text-secondary hover:bg-white/50 dark:hover:bg-brand-surface'
                    }`}
                  >{t}</button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between bg-slate-100 dark:bg-brand-bg-dark border border-slate-200 dark:border-brand-border rounded-lg px-4 py-3">
                <label htmlFor="isAdmin" className="flex items-center text-slate-800 dark:text-brand-text text-sm sm:text-base">
                    <AdminIcon className="w-5 h-5 mr-3 text-slate-500 dark:text-brand-text-secondary"/> Administrator Privileges
                </label>
                <input id="isAdmin" type="checkbox" className="h-5 w-5 rounded bg-slate-200 dark:bg-brand-surface border-slate-400 dark:border-brand-border-light text-brand-accent focus:ring-brand-accent" checked={formData.is_admin} onChange={e => onFormChange({ ...formData, is_admin: e.target.checked })} />
            </div>
        </div>
        <div className="flex flex-col sm:flex-row justify-end gap-3 mt-8">
            <button type="button" onClick={onCancel} className="py-2 px-4 rounded-lg text-slate-600 dark:text-brand-text-secondary hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">Cancel</button>
            <button type="submit" disabled={actionState.loading} className="py-2 px-5 rounded-lg bg-brand-accent text-slate-900 font-bold hover:bg-cyan-200 disabled:bg-slate-300 dark:disabled:bg-slate-600 transition-colors flex items-center justify-center">
                {actionState.loading ? <SpinnerIcon className="w-5 h-5 mr-2"/> : null}
                {actionState.loading ? 'Saving...' : 'Save Changes'}
            </button>
        </div>
    </form>
);
}

// --- User Management Components ---
const UserRow = React.memo(({ user, onEdit, onDelete }: { user: User, onEdit: (user: User) => void, onDelete: (user: User) => void }) => {
    const tierConfig = {
      ultimate: 'bg-yellow-400/10 text-yellow-400',
      pro: 'bg-brand-accent/10 text-brand-accent',
      free: 'bg-slate-200 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300'
    };
    return (
      <tr className="hover:bg-slate-50 dark:hover:bg-brand-surface-light transition-colors">
          <td className="px-4 py-3 font-medium text-slate-800 dark:text-brand-text">{user.id}</td>
          <td className="px-4 py-3 text-slate-800 dark:text-brand-text">{user.name}</td>
          <td className="px-4 py-3 text-slate-600 dark:text-brand-text-secondary">{user.email}</td>
          <td className="px-4 py-3 text-slate-600 dark:text-brand-text-secondary">{user.phone}</td>
          <td className="px-4 py-3"><span className={`px-2 py-1 text-xs font-medium rounded-full ${user.is_admin ? tierConfig.pro : tierConfig.free}`}>{user.is_admin ? 'Admin' : 'User'}</span></td>
          <td className="px-4 py-3"><span className={`px-2 py-1 text-xs font-medium rounded-full capitalize ${tierConfig[user.tier]}`}>{user.tier}</span></td>
          <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-brand-text-secondary">{format(new Date(user.created_at), 'MMM d, yyyy')}</td>
          <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-brand-text-secondary">
            {user.last_active ? formatDistanceToNow(new Date(user.last_active), { addSuffix: true }) : 'Never'}
          </td>
          <td className="px-4 py-3 text-center text-slate-600 dark:text-brand-text-secondary">{user.analyses_24h ?? 0}</td>
          <td className="px-4 py-3 text-center text-slate-600 dark:text-brand-text-secondary">{user.total_analyses ?? 0}</td>
          <td className="px-4 py-3 text-right space-x-2">
              <button onClick={() => onEdit(user)} className="p-2 text-slate-500 dark:text-brand-text-secondary hover:text-brand-accent transition-colors" aria-label={`Edit user ${user.name}`}><EditIcon className="w-4 h-4"/></button>
              <button onClick={() => onDelete(user)} className="p-2 text-slate-500 dark:text-brand-text-secondary hover:text-brand-danger transition-colors" aria-label={`Delete user ${user.name}`}><TrashIcon className="w-4 h-4"/></button>
          </td>
      </tr>
    );
});

const UserCard = React.memo(({ user, onEdit, onDelete }: { user: User, onEdit: (user: User) => void, onDelete: (user: User) => void }) => {
  const tierConfig = {
      ultimate: 'bg-yellow-400/10 text-yellow-400',
      pro: 'bg-brand-accent/10 text-brand-accent',
      free: 'bg-slate-200 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300'
  };
  return (
    <div className="bg-white dark:bg-brand-surface/50 border border-slate-200 dark:border-brand-border rounded-xl transition-all hover:border-slate-300 dark:hover:border-brand-border-light hover:shadow-lg">
      <div className="flex items-start justify-between p-4">
        <button onClick={() => onEdit(user)} className="text-left flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-brand-bg flex items-center justify-center text-brand-accent flex-shrink-0">
              <UserIcon className="w-5 h-5"/>
            </div>
            <div>
              <p className="font-bold text-slate-900 dark:text-white leading-tight">{user.name}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${user.is_admin ? tierConfig.pro : tierConfig.free}`}>{user.is_admin ? 'Admin' : 'User'}</span>
                <span className={`px-2 py-0.5 text-xs font-medium rounded-full capitalize ${tierConfig[user.tier]}`}>{user.tier}</span>
              </div>
            </div>
          </div>
          <div className="text-sm space-y-2 text-slate-500 dark:text-brand-text-secondary">
            <div className="flex items-center gap-2.5 truncate"><EmailIcon className="w-4 h-4 flex-shrink-0"/><span className="truncate">{user.email}</span></div>
            <div className="flex items-center gap-2.5"><PhoneIcon className="w-4 h-4 flex-shrink-0"/><span>{user.phone}</span></div>
          </div>
          <div className="text-xs pt-3 border-t border-slate-200 dark:border-brand-border mt-3 space-y-2 text-slate-500 dark:text-brand-text-secondary">
              <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><TimeIcon className="w-4 h-4"/>Registered</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{format(new Date(user.created_at), 'PP')}</span>
              </div>
              <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><CheckCircleIcon className="w-4 h-4"/>Last Active</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{user.last_active ? formatDistanceToNowStrict(new Date(user.last_active), { addSuffix: true }) : 'Never'}</span>
              </div>
              <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><ChartBarSquareIcon className="w-4 h-4"/>Analyses (24h)</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{user.analyses_24h ?? 0}</span>
              </div>
              <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2"><ChartBarSquareIcon className="w-4 h-4"/>Analyses (Total)</span>
                  <span className="font-semibold text-slate-800 dark:text-white">{user.total_analyses ?? 0}</span>
              </div>
          </div>
        </button>
        <div className="flex-shrink-0 ml-2">
            <button onClick={() => onDelete(user)} className="p-2 bg-slate-100 dark:bg-brand-surface rounded-md text-slate-500 dark:text-brand-text-secondary hover:text-brand-danger transition-colors" aria-label={`Delete user ${user.name}`}><TrashIcon className="w-5 h-5"/></button>
        </div>
      </div>
    </div>
  );
});

const Pagination: React.FC<{
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}> = ({ currentPage, totalItems, itemsPerPage, onPageChange }) => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  if (totalPages <= 1) return null;

  const handlePrev = () => onPageChange(Math.max(1, currentPage - 1));
  const handleNext = () => onPageChange(Math.min(totalPages, currentPage + 1));

  const startItem = (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between text-sm text-slate-500 dark:text-brand-text-secondary mt-4">
      <p>
        Showing <span className="font-semibold text-slate-800 dark:text-white">{startItem}</span> to <span className="font-semibold text-slate-800 dark:text-white">{endItem}</span> of <span className="font-semibold text-slate-800 dark:text-white">{totalItems}</span> results
      </p>
      <div className="flex items-center gap-2 mt-2 sm:mt-0">
        <button onClick={handlePrev} disabled={currentPage === 1} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed">
          <ChevronLeftIcon className="w-5 h-5" />
        </button>
        <span>Page {currentPage} of {totalPages}</span>
        <button onClick={handleNext} disabled={currentPage === totalPages} className="p-2 rounded-md hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed">
          <ChevronRightIcon className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};


const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection }>({ key: 'created_at', direction: 'desc' });
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState({ name: '', email: '', phone: '', password: '', is_admin: false, tier: 'free' as 'free' | 'pro' | 'ultimate' });
  const [actionState, setActionState] = useState<{loading: boolean, error: string | null}>({ loading: false, error: null });
  const { addToast } = useToast();

  const fetchUsers = useCallback(async () => {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem('tradesignal-auth-token');
      if (!token) { setError('Authentication token not found.'); setLoading(false); return; }

      try {
          const params = new URLSearchParams({
              page: String(currentPage),
              limit: String(ITEMS_PER_PAGE),
              search: debouncedSearch,
              sortBy: sortConfig.key,
              sortDirection: sortConfig.direction,
          });
          const response = await fetch(`/api/admin?${params.toString()}`, { headers: { 'Authorization': `Bearer ${token}` } });
          if (!response.ok) {
              const data = await response.json();
              throw new Error(data.message || `Failed to fetch users: ${response.statusText}`);
          }
          const { users: fetchedUsers, total } = await response.json();
          setUsers(fetchedUsers);
          setTotalUsers(total);
      } catch (err) {
          setError((err as Error).message);
      } finally {
          setLoading(false);
      }
  }, [currentPage, debouncedSearch, sortConfig]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1); // Reset to first page on new search
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);
  
  const handleEditClick = (user: User) => {
    setEditingUser(user);
    setEditFormData({ name: user.name, email: user.email, phone: user.phone, password: '', is_admin: user.is_admin, tier: user.tier });
    setActionState({ loading: false, error: null });
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editingUser) return;
      setActionState({ loading: true, error: null });
      const token = localStorage.getItem('tradesignal-auth-token');
      const body = { userId: editingUser.id, ...editFormData };
      if (!body.password) { delete (body as any).password; }
      
      try {
          const response = await fetch('/api/admin', {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify(body),
          });
          const data = await response.json();
          if (!response.ok) throw new Error(data.message || 'Failed to update user.');
          
          setUsers(users.map(u => u.id === editingUser.id ? { ...u, ...data } : u));
          setEditingUser(null);
          addToast('User updated successfully!', 'success');
      } catch (err) {
          setActionState({ loading: false, error: (err as Error).message });
      }
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    setActionState({ loading: true, error: null });
    const token = localStorage.getItem('tradesignal-auth-token');

    try {
        const response = await fetch('/api/admin', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ userId: deletingUser.id }),
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({message: `Failed to delete user. Status: ${response.status}`}));
          throw new Error(data.message || 'Failed to delete user.');
        }
        
        addToast('User deleted successfully!', 'success');
        fetchUsers(); // Re-fetch data to reflect deletion and update pagination
    } catch (err) {
        addToast((err as Error).message, 'error');
    } finally {
        setActionState({ loading: false, error: null });
        setDeletingUser(null);
    }
  };

  const requestSort = (key: SortKey) => {
    let direction: SortDirection = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
    setCurrentPage(1); // Reset to first page on sort
  };
  
  const SortableHeader: React.FC<{ sortKey: SortKey, label: string; className?: string }> = ({ sortKey, label, className = '' }) => {
    const isSorted = sortConfig?.key === sortKey;
    const directionIcon = sortConfig?.direction === 'asc' ? '▲' : '▼';
    
    return (
      <th scope="col" className={`px-4 py-3 ${className}`}>
        <div className="flex items-center gap-2 cursor-pointer select-none group" onClick={() => requestSort(sortKey)}>
          {label}
          <span className={isSorted ? 'text-slate-800 dark:text-white' : 'text-transparent group-hover:text-slate-500 dark:group-hover:text-brand-text-secondary'}>{directionIcon}</span>
        </div>
      </th>
    )
  }

  const renderContent = () => {
    if (loading) return <div className="flex items-center justify-center h-64 text-slate-500 dark:text-brand-text-secondary"><SpinnerIcon className="w-8 h-8" /><p className="ml-3">Loading Users...</p></div>;
    if (error) return <div className="text-center text-brand-danger h-64 flex flex-col items-center justify-center"><WarningIcon className="w-12 h-12 mb-4" /><p className="font-semibold text-lg text-slate-900 dark:text-white">Failed to Load Data</p><p className="text-sm text-slate-500 dark:text-brand-text-secondary">{error}</p></div>;
    if (totalUsers === 0 && debouncedSearch === '') return <div className="text-center h-64 flex flex-col items-center justify-center text-slate-500 dark:text-brand-text-secondary"><LogoIcon className="w-12 h-12 mb-4" /><p>No users have registered yet.</p></div>;
    if (users.length === 0) return <div className="text-center h-64 flex flex-col items-center justify-center text-slate-500 dark:text-brand-text-secondary"><p>No users match your search.</p></div>;

    return (
      <>
        {/* Desktop Table View */}
        <div className="relative overflow-x-auto custom-scrollbar border border-slate-200 dark:border-brand-border rounded-lg hidden md:block">
            <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase bg-slate-50 dark:bg-brand-bg/50 text-slate-500 dark:text-brand-text-secondary">
                    <tr>
                        <SortableHeader sortKey="id" label="ID" />
                        <SortableHeader sortKey="name" label="Name" />
                        <SortableHeader sortKey="email" label="Email" />
                        <SortableHeader sortKey="phone" label="Phone" />
                        <SortableHeader sortKey="is_admin" label="Role" />
                        <SortableHeader sortKey="tier" label="Tier" />
                        <SortableHeader sortKey="created_at" label="Registered" />
                        <SortableHeader sortKey="last_active" label="Last Active" />
                        <SortableHeader sortKey="analyses_24h" label="24h" className="text-center" />
                        <SortableHeader sortKey="total_analyses" label="Total" className="text-center" />
                        <th scope="col" className="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-brand-border">
                    {users.map((user) => <UserRow key={user.id} user={user} onEdit={handleEditClick} onDelete={setDeletingUser} />)}
                </tbody>
            </table>
        </div>
        {/* Mobile Card View */}
        <div className="space-y-4 md:hidden">
          {users.map(user => <UserCard key={user.id} user={user} onEdit={handleEditClick} onDelete={setDeletingUser} />)}
        </div>
        <Pagination currentPage={currentPage} totalItems={totalUsers} itemsPerPage={ITEMS_PER_PAGE} onPageChange={setCurrentPage} />
      </>
    );
  };
  
  return (
    <>
      <div className="animate-fade-in">
        {editingUser ? (
          <>
            <button onClick={() => setEditingUser(null)} className="flex items-center gap-2 text-slate-500 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white mb-4 transition-colors">
                <ChevronLeftIcon className="w-5 h-5" />
                Back to User List
            </button>
            <UserEditForm
                user={editingUser}
                formData={editFormData}
                onFormChange={setEditFormData}
                onSubmit={handleUpdateUser}
                onCancel={() => setEditingUser(null)}
                actionState={actionState}
            />
             <div className="mt-8 pt-6 border-t border-brand-danger/20">
                <h4 className="text-lg font-semibold text-brand-danger">Danger Zone</h4>
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-2 bg-brand-danger/5 p-4 rounded-lg border border-brand-danger/20">
                    <div>
                        <p className="font-semibold text-slate-900 dark:text-white">Delete this user</p>
                        <p className="text-sm text-slate-500 dark:text-brand-text-secondary">Once deleted, this action cannot be undone.</p>
                    </div>
                    <button onClick={() => setDeletingUser(editingUser)} className="mt-3 sm:mt-0 bg-brand-danger text-white font-bold py-2 px-4 rounded-lg text-sm hover:bg-red-500 transition-colors flex-shrink-0">
                        Delete User
                    </button>
                </div>
            </div>
          </>
        ) : (
          <>
            <div className="mb-6">
              <input 
                  type="text"
                  placeholder="Search by name, email, or phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-white dark:bg-brand-bg/70 border border-slate-300 dark:border-brand-border rounded-lg px-4 py-2 transition-all text-slate-900 dark:text-brand-text placeholder-slate-400 dark:placeholder-brand-text-secondary focus:outline-none focus:border-brand-accent/70 focus:shadow-[0_0_15px_rgba(59,130,246,0.1)] dark:focus:shadow-[0_0_15px_rgba(59,130,246,0.2)]"
              />
            </div>
            {renderContent()}
          </>
        )}
      </div>

      {deletingUser && (
        <Modal onClose={() => setDeletingUser(null)} containerClassName="max-w-md">
            <div className="p-6">
                <div className="text-center">
                    <div className="w-16 h-16 bg-brand-danger/10 border-2 border-brand-danger/20 rounded-full mx-auto flex items-center justify-center mb-4">
                        <TrashIcon className="w-8 h-8 text-brand-danger"/>
                    </div>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Permanently Delete User</h3>
                    <p className="text-slate-500 dark:text-brand-text-secondary mt-2">You are about to delete the following user:</p>
                </div>
    
                <div className="my-6 bg-slate-100 dark:bg-brand-bg-dark/50 border border-slate-200 dark:border-brand-border rounded-lg p-4 text-center">
                    <p className="text-lg font-bold text-slate-900 dark:text-white">{deletingUser.name}</p>
                    <p className="text-sm text-slate-500 dark:text-brand-text-secondary">{deletingUser.email}</p>
                </div>
                
                <p className="text-center text-sm font-semibold text-amber-500 dark:text-amber-400 bg-amber-500/10 p-3 rounded-lg">
                    This action is irreversible and cannot be undone.
                </p>

                <div className="flex flex-col sm:flex-row justify-center gap-4 mt-8">
                    <button onClick={() => setDeletingUser(null)} className="py-2.5 px-6 rounded-lg text-slate-700 dark:text-brand-text font-semibold hover:bg-slate-100 dark:hover:bg-white/10 transition-colors w-full sm:w-auto">
                        Cancel
                    </button>
                    <button onClick={handleDeleteUser} disabled={actionState.loading} className="py-2.5 px-6 rounded-lg bg-brand-danger text-white font-bold hover:bg-red-500 disabled:bg-slate-600 transition-colors flex items-center justify-center w-full sm:w-auto">
                        {actionState.loading ? <SpinnerIcon className="w-5 h-5 mr-2"/> : null}
                        {actionState.loading ? 'Deleting...' : 'Yes, Delete User'}
                    </button>
                </div>
            </div>
        </Modal>
      )}
    </>
  );
};


// --- API Key Management Components ---
interface ApiKey {
  id: number;
  key_preview: string;
  last_used_at: string | null;
  is_active: boolean;
  failure_count: number;
  priority: 1 | 2 | 3;
  cooldown_until: string | null;
  usage_count: number;
}
type KeyStatus = 'checking' | 'valid' | 'invalid';
const priorityLevels: { [key: number]: { label: string; description: string; color: string; darkColor: string } } = {
  3: { label: 'High', description: 'Used for Chart Analysis', color: 'bg-brand-accent', darkColor: 'bg-brand-accent' },
  2: { label: 'Medium', description: 'Used for Market Scanner', color: 'bg-indigo-400', darkColor: 'bg-indigo-400' },
  1: { label: 'Low', description: 'Used for Market Pulse', color: 'bg-slate-500', darkColor: 'bg-slate-500' },
};


const ApiSettings: React.FC<{
    serviceType: 'gemini' | 'finnhub' | 'moralis';
    title: string;
    description: string;
    inputPlaceholder: string;
}> = ({ serviceType, title, description, inputPlaceholder }) => {
    const [keys, setKeys] = useState<ApiKey[]>([]);
    const [newKey, setNewKey] = useState('');
    const [newKeyPriority, setNewKeyPriority] = useState<1|2|3>(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string|null>(null);
    const [actionState, setActionState] = useState({loading: false, error: null as string|null});
    const [deletingKey, setDeletingKey] = useState<ApiKey | null>(null);
    const [keyStatuses, setKeyStatuses] = useState<{ [keyId: number]: KeyStatus }>({});
    const [isCheckingAll, setIsCheckingAll] = useState(false);
    const [copiedKeyId, setCopiedKeyId] = useState<number | null>(null);
    const [schemaError, setSchemaError] = useState<string|null>(null);
    const { addToast } = useToast();

    const fetchKeys = useCallback(async () => {
        setLoading(true);
        setError(null);
        const token = localStorage.getItem('tradesignal-auth-token');
        try {
            const res = await fetch(`/api/admin?action=apikeys&service=${serviceType}`, { headers: { 'Authorization': `Bearer ${token}` } });
            if (!res.ok) throw new Error( (await res.json()).message || 'Failed to fetch API keys');
            setKeys(await res.json());
        } catch (err) { setError((err as Error).message); } 
        finally { setLoading(false); }
    }, [serviceType]);

    useEffect(() => { fetchKeys(); }, [fetchKeys]);
    
    const handleKeyAction = useCallback(async (action: 'checkapikey' | 'resetapikey', keyId: number) => {
        if (action === 'checkapikey') {
            setKeyStatuses(prev => ({ ...prev, [keyId]: 'checking' }));
        }
        const token = localStorage.getItem('tradesignal-auth-token');
        try {
            const res = await fetch(`/api/admin?action=${action}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ keyId }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Action failed');
            if (action === 'checkapikey') {
                setKeyStatuses(prev => ({ ...prev, [keyId]: 'valid' }));
                addToast(`Key ending in ...${keys.find(k=>k.id===keyId)?.key_preview} is valid.`, 'success');
            } else {
                 addToast(`Key ending in ...${keys.find(k=>k.id===keyId)?.key_preview} has been reset.`, 'info');
            }
            await fetchKeys();
        } catch (err) {
            if (action === 'checkapikey') {
                setKeyStatuses(prev => ({ ...prev, [keyId]: 'invalid' }));
                addToast(`Key check failed: ${(err as Error).message}`, 'error');
            } else {
                addToast(`Failed to reset key: ${(err as Error).message}`, 'error');
            }
        }
    }, [fetchKeys, addToast, keys]);

    const handleCheckAllKeys = async () => {
        setIsCheckingAll(true);
        const checkPromises = keys.map(key => handleKeyAction('checkapikey', key.id));
        await Promise.allSettled(checkPromises);
        setIsCheckingAll(false);
    };

    const handlePriorityChange = async (keyId: number, priority: ApiKey['priority']) => {
        const originalKeys = [...keys];
        setKeys(currentKeys => currentKeys.map(k => k.id === keyId ? { ...k, priority } : k));
        const token = localStorage.getItem('tradesignal-auth-token');
        try {
             const res = await fetch('/api/admin?action=apikeys', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ keyId, priority }),
            });
            if (!res.ok) {
                const data = await res.json();
                if (data.message && data.message.includes('outdated')) setSchemaError(data.message);
                throw new Error(data.message || "Failed to update priority");
            }
        } catch (error) {
            addToast(`Failed to update priority: ${(error as Error).message}`, 'error');
            setKeys(originalKeys);
        }
    };

    const handleCopyKey = async (keyId: number) => {
        setCopiedKeyId(keyId);
        const token = localStorage.getItem('tradesignal-auth-token');
        try {
            const res = await fetch('/api/admin?action=getapikey', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ keyId }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch key');
            await navigator.clipboard.writeText(data.apiKey);
            addToast('Full API Key copied to clipboard', 'success');
        } catch (error) {
            addToast(`Copy failed: ${(error as Error).message}`, 'error');
        } finally {
            setTimeout(() => setCopiedKeyId(null), 2000);
        }
    };

    const handleAddKey = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newKey.trim()) return;
        setActionState({ loading: true, error: null });
        const token = localStorage.getItem('tradesignal-auth-token');
        try {
            const res = await fetch('/api/admin?action=apikeys', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ apiKey: newKey.trim(), service: serviceType, priority: newKeyPriority }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to add key');
            addToast('API Key added successfully', 'success');
            setNewKey('');
            await fetchKeys();
        } catch (err) { 
            setActionState({ loading: false, error: (err as Error).message }); 
        } finally { 
            setActionState(s => ({...s, loading: false })); 
        }
    };
    
    const handleDeleteKey = async () => {
        if (!deletingKey) return;
        setActionState({ loading: true, error: null });
        const token = localStorage.getItem('tradesignal-auth-token');
        try {
            const res = await fetch('/api/admin?action=apikeys', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                body: JSON.stringify({ keyId: deletingKey.id }),
            });
            if (!res.ok) throw new Error((await res.json()).message || 'Failed to delete key');
            addToast('API Key deleted successfully', 'success');
            setDeletingKey(null);
            await fetchKeys();
        } catch (err) { addToast(`Error deleting key: ${(err as Error).message}`, 'error'); }
        finally { setActionState({ loading: false, error: actionState.error }); setDeletingKey(null); }
    }

    const renderKeyList = () => {
        if (loading) return <div className="flex justify-center items-center h-40 text-slate-500 dark:text-brand-text-secondary"><SpinnerIcon className="w-8 h-8" /></div>
        if (error) return <div className="text-center text-brand-danger p-4"><p className="font-semibold text-slate-900 dark:text-white">Error</p><p>{error}</p></div>
        if (keys.length === 0) return <div className="text-center text-slate-500 dark:text-brand-text-secondary p-8 border-2 border-dashed border-slate-300 dark:border-brand-border rounded-lg"><p>No {title} keys have been added yet.</p><p className="text-xs mt-1">Add a key above to enable this service.</p></div>

        const KeyListItem: React.FC<{apiKey: ApiKey}> = ({ apiKey }) => {
            const statusConfig = { color: 'bg-brand-success', text: 'Active', tooltip: 'This key is in the active rotation pool.' };
            const checkStatus = keyStatuses[apiKey.id];
            
            const PrioritySelector = () => (
                <div className={`flex items-center bg-slate-100 dark:bg-brand-bg p-1 rounded-lg border border-slate-200 dark:border-brand-border ${schemaError ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    {(Object.keys(priorityLevels).map(Number).sort((a,b) => a-b) as (1|2|3)[]).map(level => (
                        <button
                            key={level}
                            onClick={() => handlePriorityChange(apiKey.id, level)}
                            disabled={!!schemaError}
                            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all duration-200 ${apiKey.priority === level && !schemaError ? `${priorityLevels[level].color} text-slate-900 shadow-sm` : 'text-slate-600 dark:text-brand-text-secondary hover:bg-slate-200 dark:hover:bg-brand-surface'}`}
                            title={priorityLevels[level].description}
                        >
                            {priorityLevels[level].label}
                        </button>
                    ))}
                </div>
            );

            return (
                 <li key={apiKey.id} className="bg-white dark:bg-brand-bg/50 border border-slate-200 dark:border-brand-border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 flex-1">
                        <KeyIcon className={`w-6 h-6 flex-shrink-0 text-brand-accent`} />
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-mono text-slate-900 dark:text-white truncate">...{apiKey.key_preview}</p>
                                <span className="px-1.5 py-0.5 text-xs font-mono rounded bg-slate-100 dark:bg-brand-bg text-slate-500 dark:text-brand-text-secondary border border-slate-200 dark:border-brand-border">ID: {apiKey.id}</span>
                                <button onClick={() => handleCopyKey(apiKey.id)} className="text-slate-400 dark:text-brand-text-secondary hover:text-slate-800 dark:hover:text-white transition-colors" title="Copy full key">
                                    {copiedKeyId === apiKey.id ? <ClipboardCheckIcon className="w-4 h-4 text-brand-success" /> : <ClipboardIcon className="w-4 h-4" />}
                                </button>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-brand-text-secondary mt-1">
                                Last used: {apiKey.last_used_at ? `${formatDistanceToNow(new Date(apiKey.last_used_at))} ago` : 'Never'}
                                <span className="mx-2">·</span>
                                Failures: {apiKey.failure_count}
                                <span className="mx-2">·</span>
                                Usage: {apiKey.usage_count.toLocaleString()}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 flex-wrap">
                        {serviceType === 'finnhub' && <PrioritySelector />}
                        <div className="flex items-center gap-2 text-xs group relative" title={statusConfig.tooltip}>
                           <div className={`w-3 h-3 rounded-full ${statusConfig.color}`}></div>
                           <span className="text-slate-500 dark:text-brand-text-secondary">{statusConfig.text}</span>
                           {checkStatus && (
                                <span className={`ml-1 px-1.5 py-0.5 rounded-full text-white text-[10px] ${checkStatus === 'checking' ? 'bg-blue-500' : checkStatus === 'valid' ? 'bg-brand-success' : 'bg-brand-danger'}`}>
                                    {checkStatus}
                                </span>
                            )}
                        </div>
                         <div className="w-px h-6 bg-slate-200 dark:bg-brand-border hidden sm:block"></div>
                        <div className="flex items-center gap-1 sm:gap-2 text-slate-500 dark:text-brand-text-secondary">
                           <button onClick={() => handleKeyAction('resetapikey', apiKey.id)} className="p-2 hover:text-brand-accent transition-colors" title="Reset Failure Counter">
                                <ResetIcon className="w-4 h-4" />
                           </button>
                           <button onClick={() => handleKeyAction('checkapikey', apiKey.id)} disabled={checkStatus === 'checking'} className="p-2 hover:text-brand-accent disabled:opacity-50 disabled:cursor-wait transition-colors" title="Check Key Validity">
                                {checkStatus === 'checking' ? <SpinnerIcon className="w-4 h-4 text-blue-400" /> : <ShieldCheckIcon className="w-4 h-4" />}
                           </button>
                           <button onClick={() => setDeletingKey(apiKey)} className="p-2 hover:text-brand-danger transition-colors" title="Delete Key">
                                <TrashIcon className="w-4 h-4"/>
                           </button>
                        </div>
                    </div>
                </li>
            )
        }

        return <ul className="space-y-3">{keys.map(key => <KeyListItem key={key.id} apiKey={key} />)}</ul>;
    }

    return (
        <div className="animate-fade-in">
            <p className="text-slate-500 dark:text-brand-text-secondary text-sm mb-4">
                {description}
            </p>
             {serviceType === 'finnhub' && schemaError && (
                 <div className="bg-brand-warning/10 border border-brand-warning/30 text-brand-warning text-sm p-4 rounded-lg my-4 flex items-start gap-3">
                     <WarningIcon className="w-5 h-5 mt-0.5 flex-shrink-0"/>
                     <div>
                        <strong className="font-semibold text-amber-300 block">Database Schema Outdated</strong>
                        <p className="mt-1">{schemaError} To enable key prioritization, please ask your administrator to update the database schema as per the instructions in `api/data.ts`.</p>
                     </div>
                 </div>
            )}
            <div className="bg-slate-100 dark:bg-brand-surface/50 p-4 rounded-xl border border-slate-200 dark:border-brand-border mb-6 space-y-4">
                <form onSubmit={handleAddKey}>
                    <div className="flex flex-col sm:flex-row gap-3">
                        <input type="text" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder={inputPlaceholder} className="flex-grow bg-white dark:bg-brand-bg/70 border border-slate-300 dark:border-brand-border rounded-lg px-4 py-2 transition-all text-slate-900 dark:text-brand-text placeholder-slate-400 dark:placeholder-brand-text-secondary focus:outline-none focus:border-brand-accent/70"/>
                        <button type="submit" disabled={actionState.loading} className="bg-brand-accent text-slate-900 font-bold py-2 px-5 rounded-lg transition-colors hover:bg-cyan-200 disabled:opacity-50 flex items-center justify-center gap-2">
                            {actionState.loading ? <SpinnerIcon className="w-5 h-5"/> : <PlusIcon className="w-5 h-5"/>}
                            Add Key
                        </button>
                    </div>
                     {serviceType === 'finnhub' && (
                        <div className="mt-3 pt-3 border-t border-slate-200 dark:border-brand-border">
                            <label className={`text-sm font-semibold mb-2 block transition-colors ${schemaError ? 'text-slate-500 dark:text-brand-text-secondary' : 'text-slate-900 dark:text-white'}`}>Priority Level</label>
                            <div className="flex items-center justify-around gap-2 p-2 bg-slate-200 dark:bg-brand-bg rounded-lg">
                                 {(Object.keys(priorityLevels).map(Number).sort((a,b) => b-a) as (1|2|3)[]).map(level => (
                                    <button
                                        type="button"
                                        key={level}
                                        onClick={() => setNewKeyPriority(level)}
                                        disabled={!!schemaError}
                                        className={`flex-1 text-center p-2 rounded-md transition-all text-sm font-semibold ${newKeyPriority === level && !schemaError ? `${priorityLevels[level].color} text-slate-900 shadow-lg` : 'bg-slate-50 dark:bg-brand-surface/50 text-slate-600 dark:text-brand-text-secondary hover:bg-white dark:hover:bg-brand-surface'} ${schemaError ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    >
                                        {priorityLevels[level].label}
                                        <p className="text-xs font-normal opacity-80">{priorityLevels[level].description}</p>
                                    </button>
                                 ))}
                            </div>
                        </div>
                    )}
                </form>
                {actionState.error && <p className="text-brand-danger text-sm mt-2">{actionState.error}</p>}
                 <div className="border-t border-slate-200 dark:border-brand-border pt-4">
                     <button
                         onClick={handleCheckAllKeys}
                         disabled={isCheckingAll || keys.length === 0}
                         className="w-full sm:w-auto bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all text-xs border border-slate-300 dark:border-brand-border hover:enabled:border-slate-400 dark:hover:enabled:border-brand-border-light hover:enabled:text-slate-900 dark:hover:enabled:text-white disabled:opacity-50 flex items-center justify-center"
                     >
                         {isCheckingAll ? <SpinnerIcon className="w-4 h-4 mr-2" /> : <ShieldCheckIcon className="w-4 h-4 mr-2" />}
                         {isCheckingAll ? 'Checking All Keys...' : 'Check Status of All Keys'}
                     </button>
                 </div>
            </div>
            {renderKeyList()}
            
            {deletingKey && (
                <Modal onClose={() => setDeletingKey(null)}>
                     <div className="p-4 sm:p-8 text-center">
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Delete API Key</h3>
                        <p className="text-slate-500 dark:text-brand-text-secondary mt-2">Are you sure you want to delete the key <code className="text-slate-800 dark:text-white bg-slate-100 dark:bg-brand-bg px-1 py-0.5 rounded">...{deletingKey.key_preview}</code>? This action cannot be undone.</p>
                        <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
                            <button onClick={() => setDeletingKey(null)} className="py-2 px-5 rounded-lg text-slate-600 dark:text-brand-text-secondary hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">Cancel</button>
                            <button onClick={handleDeleteKey} disabled={actionState.loading} className="py-2 px-5 rounded-lg bg-brand-danger text-white font-bold hover:bg-pink-500 disabled:bg-slate-600 transition-colors flex items-center justify-center">
                                {actionState.loading ? <SpinnerIcon className="w-5 h-5 mr-2"/> : null}
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                </Modal>
            )}
        </div>
    );
};

// --- Error Log Viewer ---
const ErrorLogItem: React.FC<{ log: ErrorLogEntry }> = React.memo(({ log }) => {
    const [isOpen, setIsOpen] = useState(false);
    const { error, timestamp } = log;
    const context = (error as any).context || null;

    return (
        <li className="bg-slate-50 dark:bg-brand-bg/50 border border-slate-200 dark:border-brand-border rounded-lg overflow-hidden">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-3 sm:p-4 text-left transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
                aria-expanded={isOpen}
            >
                <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm text-red-500 dark:text-red-400 truncate">{error.message}</p>
                    <p className="text-xs text-slate-500 dark:text-brand-text-secondary mt-1">{timestamp.toLocaleString()}</p>
                </div>
                <ChevronRightIcon className={`w-5 h-5 text-slate-500 dark:text-brand-text-secondary flex-shrink-0 ml-4 transition-transform duration-200 ${isOpen ? 'rotate-90' : ''}`} />
            </button>
            {isOpen && (
                <div className="p-3 sm:p-4 border-t border-slate-200/50 dark:border-brand-border/50 bg-slate-100 dark:bg-black/20 text-sm animate-fade-in" style={{animationDuration: '200ms'}}>
                    {context && (
                        <div className="mb-3">
                            <p className="text-xs font-semibold uppercase text-slate-500 dark:text-brand-text-secondary tracking-wider">Context</p>
                            <pre className="font-mono text-cyan-700 dark:text-cyan-300 bg-slate-200 dark:bg-brand-bg p-2 rounded-md mt-1 text-xs whitespace-pre-wrap max-h-60 overflow-auto custom-scrollbar">
                                {JSON.stringify(context, null, 2)}
                            </pre>
                        </div>
                    )}
                    <div>
                        <p className="text-xs font-semibold uppercase text-slate-500 dark:text-brand-text-secondary tracking-wider">Stack Trace</p>
                        <pre className="font-mono text-slate-600 dark:text-brand-text-secondary bg-slate-200 dark:bg-brand-bg p-2 rounded-md mt-1 text-xs whitespace-pre-wrap max-h-60 overflow-auto custom-scrollbar">
                            {error.stack || 'No stack trace available.'}
                        </pre>
                    </div>
                </div>
            )}
        </li>
    );
});

const ErrorLogViewer: React.FC<{ errorLog: ErrorLogEntry[], onClearLogs: () => void }> = ({ errorLog, onClearLogs }) => {
    if (errorLog.length === 0) {
        return (
            <div className="text-center p-8 sm:p-12 border-2 border-dashed border-slate-300 dark:border-brand-border rounded-lg animate-fade-in">
                <CheckCircleIcon className="w-12 h-12 mx-auto text-brand-success mb-4" />
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">No Errors Logged</h3>
                <p className="text-slate-500 dark:text-brand-text-secondary mt-1">The application has been running smoothly.</p>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-center mb-4 gap-3">
                <p className="text-slate-500 dark:text-brand-text-secondary text-sm">{errorLog.length} error(s) have been logged.</p>
                <button
                    onClick={onClearLogs}
                    className="flex items-center gap-2 bg-white dark:bg-brand-surface text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all text-sm border border-slate-300 dark:border-brand-border hover:border-brand-danger hover:text-brand-danger"
                >
                    <TrashIcon className="w-4 h-4" /> Clear Logs
                </button>
            </div>
            <ul className="space-y-3">
                {errorLog.map((log, index) => <ErrorLogItem key={index} log={log} />)}
            </ul>
        </div>
    );
};

// --- Main Admin Panel ---
type AdminView = 'users' | 'gemini' | 'finnhub' | 'moralis' | 'logs' | 'settings';

const AdminPanel: React.FC<AdminPanelProps> = ({ onBack, errorLog, onClearErrorLog }) => {
  const [view, setView] = useState<AdminView>('users');
  const [isClearingLogs, setIsClearingLogs] = useState(false);
  const [actionState, setActionState] = useState<{loading: boolean, error: string | null}>({ loading: false, error: null });
  const [refreshKey, setRefreshKey] = useState(0);
  const { addToast } = useToast();
  const { viewAsAdmin, setViewAsAdmin } = useAuth();
  
  const handleClearAllLogs = useCallback(async () => {
    setActionState({ loading: true, error: null });
    const token = localStorage.getItem('tradesignal-auth-token');
    try {
        const res = await fetch('/api/admin?action=clearalllogs', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to clear logs');
        setIsClearingLogs(false);
        addToast('All telemetry data cleared successfully!', 'success');
        setRefreshKey(k => k + 1);
    } catch (err) {
        setActionState({ loading: false, error: (err as Error).message });
        addToast((err as Error).message, 'error');
        setIsClearingLogs(false);
    } finally {
        setActionState(s => ({...s, loading: false }));
    }
  }, [addToast]);

  const ViewToggle: React.FC<{current: AdminView, target: AdminView, setView: (v: AdminView)=>void, label: string, icon: React.ReactNode, children?: React.ReactNode}> = ({current, target, setView, label, icon, children}) => (
      <button onClick={() => setView(target)} className={`flex-shrink-0 whitespace-nowrap flex items-center justify-center sm:justify-start gap-2 py-2 px-3 sm:px-4 rounded-lg text-sm font-semibold transition-colors ${current === target ? 'bg-brand-accent/10 text-brand-accent' : 'text-slate-500 dark:text-brand-text-secondary hover:bg-slate-100 dark:hover:bg-white/10'}`}>
          {icon} <span className="hidden sm:inline">{label}</span> {children}
      </button>
  );

  const viewConfig = {
      users: { title: 'User Management', description: 'Manage all registered users.'},
      gemini: { title: 'Gemini API Settings', description: "Add one or more Gemini API keys for analysis. If a key fails, the system immediately tries the next available key in rotation, ensuring maximum uptime." },
      finnhub: { title: 'Finnhub API Settings', description: "Manage and prioritize Finnhub API keys for market data. If a key is rate-limited or fails, the system immediately rotates to the next available key to fulfill the request. Keys are never deactivated." },
      moralis: { title: 'Moralis API Settings', description: "Manage Moralis API keys used for fetching on-chain data for cryptocurrency analysis." },
      logs: { title: 'Error Logs', description: "Review runtime errors with debug context that have occurred in the application." },
      settings: { title: 'Admin Settings', description: 'Configure admin-specific preferences and behaviors.'},
  };

  return (
    <div className="w-full animate-fade-in">
      <div className="bg-slate-50/80 dark:bg-brand-surface backdrop-blur-2xl p-4 sm:p-8 rounded-2xl shadow-glass border border-slate-200 dark:border-brand-border">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{viewConfig[view].title}</h2>
              <p className="text-slate-500 dark:text-brand-text-secondary mt-1">{viewConfig[view].description}</p>
            </div>
            <button onClick={onBack} className="w-full sm:w-auto flex items-center justify-center bg-white dark:bg-brand-surface-light text-slate-800 dark:text-brand-text font-semibold py-2 px-4 rounded-lg transition-all border border-slate-300 dark:border-brand-border hover:border-slate-400 dark:hover:border-brand-border-light hover:bg-slate-100 dark:hover:bg-white/10 flex-shrink-0">&larr; Back to App</button>
          </div>

          <div className="border-b border-slate-200 dark:border-brand-border mb-6">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
              <ViewToggle current={view} target="users" setView={setView} label="User Management" icon={<UserIcon className="w-4 h-4" />}/>
              <ViewToggle current={view} target="gemini" setView={setView} label="Gemini API" icon={<LogoIcon className="w-4 h-4" />}/>
              <ViewToggle current={view} target="finnhub" setView={setView} label="Finnhub API" icon={<ChartBarSquareIcon className="w-4 h-4" />}/>
              <ViewToggle current={view} target="moralis" setView={setView} label="Moralis API" icon={<CubeIcon className="w-4 h-4" />}/>
              <ViewToggle current={view} target="settings" setView={setView} label="Settings" icon={<CogIcon className="w-4 h-4" />}/>
               <ViewToggle current={view} target="logs" setView={setView} label="Error Logs" icon={<WarningIcon className="w-4 h-4" />}>
                  {errorLog.length > 0 && (
                      <span className={`ml-2 bg-brand-danger text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center transition-opacity ${view !== 'logs' ? 'animate-pulse' : ''}`}>{errorLog.length > 9 ? '9+' : errorLog.length}</span>
                  )}
              </ViewToggle>
            </div>
          </div>
          
          {view === 'users' && <UserManagement />}
          {view === 'gemini' && 
            <ApiSettings 
              key={`gemini-${refreshKey}`}
              serviceType="gemini"
              title="Gemini API"
              description={viewConfig.gemini.description}
              inputPlaceholder="Paste new Gemini API Key..."
            />
          }
           {view === 'finnhub' && 
            <ApiSettings 
              key={`finnhub-${refreshKey}`}
              serviceType="finnhub"
              title="Finnhub API"
              description={viewConfig.finnhub.description}
              inputPlaceholder="Paste new Finnhub API Key..."
            />
          }
           {view === 'moralis' && 
            <ApiSettings 
              key={`moralis-${refreshKey}`}
              serviceType="moralis"
              title="Moralis API"
              description={viewConfig.moralis.description}
              inputPlaceholder="Paste new Moralis API Key..."
            />
          }
          {view === 'settings' && (
            <div className="animate-fade-in space-y-4">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Appearance</h3>
                <div className="bg-slate-100 dark:bg-brand-bg-dark border border-slate-200 dark:border-brand-border rounded-lg p-4 flex items-center justify-between">
                    <div>
                        <label htmlFor="viewAsAdminToggle" className="font-semibold text-slate-800 dark:text-brand-text">Show In-App Admin Tools</label>
                        <p className="text-sm text-slate-500 dark:text-brand-text-secondary mt-1">
                            Enable to see debug panels and extra controls. Disable to view the app as a regular user.
                        </p>
                    </div>
                    <button
                        id="viewAsAdminToggle"
                        role="switch"
                        aria-checked={viewAsAdmin}
                        onClick={() => setViewAsAdmin(!viewAsAdmin)}
                        className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 focus:ring-offset-slate-100 dark:focus:ring-offset-brand-bg-dark ${
                            viewAsAdmin ? 'bg-brand-accent' : 'bg-slate-300 dark:bg-brand-surface-light'
                        }`}
                    >
                        <span
                            aria-hidden="true"
                            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                viewAsAdmin ? 'translate-x-6' : 'translate-x-1'
                            }`}
                        />
                    </button>
                </div>
            </div>
          )}
          {view === 'logs' && <ErrorLogViewer errorLog={errorLog} onClearLogs={onClearErrorLog} />}


          <div className="mt-8 pt-6 border-t border-brand-danger/20">
              <h4 className="text-lg font-semibold text-brand-danger">Danger Zone</h4>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mt-2 bg-brand-danger/5 p-4 rounded-lg border border-brand-danger/20">
                  <div>
                      <p className="font-semibold text-slate-900 dark:text-white">Clear All Telemetry Data</p>
                      <p className="text-sm text-slate-500 dark:text-brand-text-secondary">This permanently deletes all Finnhub & user analysis logs and resets all API key failure/usage counters to zero.</p>
                  </div>
                  <button onClick={() => setIsClearingLogs(true)} className="mt-3 sm:mt-0 bg-brand-danger text-white font-bold py-2 px-4 rounded-lg text-sm hover:bg-red-500 transition-colors flex-shrink-0">
                      Clear All Logs
                  </button>
              </div>
          </div>
      </div>
       {isClearingLogs && (
         <Modal onClose={() => setIsClearingLogs(false)}>
             <div className="p-4 sm:p-8 text-center">
                <div className="w-16 h-16 bg-brand-danger/10 border-2 border-brand-danger/20 rounded-full mx-auto flex items-center justify-center mb-4"> <TrashIcon className="w-8 h-8 text-brand-danger"/> </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Clear All Telemetry Data</h3>
                <p className="text-slate-500 dark:text-brand-text-secondary mt-2">Are you sure you want to permanently delete all API usage history and reset all counters? This action cannot be undone.</p>
                <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
                    <button onClick={() => setIsClearingLogs(false)} className="py-2 px-5 rounded-lg text-slate-600 dark:text-brand-text-secondary hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">Cancel</button>
                    <button onClick={handleClearAllLogs} disabled={actionState.loading} className="py-2 px-5 rounded-lg bg-brand-danger text-white font-bold hover:bg-pink-500 disabled:bg-slate-600 transition-colors flex items-center justify-center">
                        {actionState.loading ? <SpinnerIcon className="w-5 h-5 mr-2"/> : null}
                        {actionState.loading ? 'Clearing...' : 'Confirm Clear'}
                    </button>
                </div>
            </div>
         </Modal>
    )}
    </div>
  );
};

export default AdminPanel;