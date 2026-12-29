import { CheckSquare, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/ui/Button';
import styles from './DashboardLayout.module.css';

export function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <div className={styles.shell}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <div className={styles.brand}>
            <CheckSquare size={22} />
            <span>TaskFlow</span>
          </div>

          <div className={styles.userSection}>
            <div className={styles.userBadge} title={user?.email}>
              <span className={styles.avatar} aria-hidden="true">
                {initial}
              </span>
              <span className={styles.userName}>{user?.name}</span>
            </div>
            <Button variant="ghost" size="sm" onClick={logout} aria-label="Log out">
              <LogOut size={16} />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </header>

      <main className={styles.main}>{children}</main>
    </div>
  );
}
