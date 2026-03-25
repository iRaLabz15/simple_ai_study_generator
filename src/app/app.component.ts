import { Component } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent {
  // Auth State
  isLoggedIn = false;
  showRegister = false;
  authData = { username: '', password: '' };
  userId: number | null = null;

  // Generator State
  subjects: string[] = [
    'Mathematics', 'Science', 'History', 'Programming',
    'Literature', 'Psychology', 'Economics', 'Art'
  ];
  selectedSubject = '';
  customTopic = '';
  topic = '';

  currentTip = '';
  history: any[] = [];
  isLoading = false;

  constructor(private http: HttpClient) { }

  toggleAuth() {
    this.showRegister = !this.showRegister;
    this.authData = { username: '', password: '' };
  }

  handleAuth() {
    const endpoint = this.showRegister ? 'register' : 'login';
    this.http.post<any>(`http://localhost:3000/api/${endpoint}`, this.authData)
      .subscribe({
        next: (res) => {
          this.userId = res.userId;
          this.isLoggedIn = true;
          this.loadHistory();
        },
        error: (err) => alert(err.error.error || "Something went wrong")
      });
  }

  getTip() {
    const finalTopic = this.selectedSubject === 'Other' ? this.customTopic : this.selectedSubject;

    if (!finalTopic || !this.userId) {
      alert("Please select a subject or type a custom topic!");
      return;
    }

    // Ensure the main topic variable matches the user's choice
    this.topic = finalTopic;
    this.isLoading = true;

    this.http.post<any>('http://localhost:3000/api/get-tip', {
      topic: this.topic,
      userId: this.userId
    }).subscribe({
      next: (res) => {
        this.currentTip = res.tip;
        this.isLoading = false;
        this.loadHistory(); // Refresh history after getting a new tip
      },
      error: () => {
        this.isLoading = false;
        alert("Error fetching tip.");
      }
    });
  }

  loadHistory() {
    if (!this.userId) return;

    this.http.get<any>(`http://localhost:3000/api/history/${this.userId}`)
      .subscribe({
        next: (data) => {
          console.log("HISTORY DATA FROM BACKEND:", data); // <-- Look for this in F12 Console!

          // Safety check: if backend wraps the array inside an object (like { history: [...] })
          if (data && data.history) {
            this.history = data.history;
          }
          // If it's already a direct array
          else if (Array.isArray(data)) {
            this.history = data;
          }
          // Fallback
          else {
            this.history = [];
          }
        },
        error: (err) => {
          console.error("Failed to load history:", err);
          this.history = [];
        }
      });
  }

  logout() {
    this.isLoggedIn = false;
    this.userId = null;
    this.currentTip = '';
    this.history = [];
    this.selectedSubject = '';
    this.customTopic = '';
    this.topic = '';
  }
}