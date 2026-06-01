import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root'
})
export class AnalyticsApiService {

  private http = inject(HttpClient);

  getEngagementAnalytics() {
    return this.http.get<any[]>(
      '/api/analytics/engagement'
    );
  }
}