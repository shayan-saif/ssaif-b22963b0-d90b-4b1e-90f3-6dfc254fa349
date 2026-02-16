import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuditService, AuditLogEntry } from '../../core/services/audit.service';

@Component({
  standalone: true,
  imports: [CommonModule, RouterModule],
  selector: 'app-audit',
  templateUrl: './audit.html',
  styleUrl: './audit.css',
})
export class AuditComponent implements OnInit {
  private auditService = inject(AuditService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  logs: AuditLogEntry[] = [];
  loading = true;
  error: string | null = null;
  isDarkMode = false;

  ngOnInit() {
    this.updateDarkModeState();
    this.loadLogs();
  }

  updateDarkModeState() {
    this.isDarkMode = document.documentElement.classList.contains('dark');
  }

  toggleDarkMode() {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('darkMode', this.isDarkMode.toString());
    if (this.isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }

  loadLogs() {
    this.loading = true;
    this.error = null;
    this.auditService.getLogs(100).subscribe({
      next: (data) => {
        this.logs = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.error = err.error?.message || err.message || 'Failed to load audit logs';
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  formatTimestamp(ts: string): string {
    const d = new Date(ts);
    return d.toLocaleString();
  }

  onLogout() {
    localStorage.removeItem('token');
    this.router.navigate(['/login']);
  }
}
