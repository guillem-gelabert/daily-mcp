import fetch from "node-fetch";

export interface DailyUser {
  dataRetention: number;
  lastSynced: string | null;
}

export interface DailyActivity {
  id: number;
  name: string;
  group: string | null;
  lastUsed: string | null;
  archived: boolean;
}

export interface DailySummaryActivity {
  activity: string;
  group: string | null;
  duration: number;
}

export interface DailyTimesheetDay {
  date: string;
  activities: Array<{
    activity: string;
    group: string | null;
    duration: number;
  }>;
}

export interface DailyNewActivity {
  name: string;
  group?: string | null;
}

export class DailyApiClient {
  private apiKey: string;
  private baseUrl: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.baseUrl = "https://api.dailytimetracking.com";
  }

  private async makeRequest<T>(
    endpoint: string,
    options: any = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "API-Key": this.apiKey,
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Daily API Error ${response.status}: ${errorText}`);
    }

    if (response.status === 204) {
      return {} as T;
    }

    return response.json() as Promise<T>;
  }

  async getUser(): Promise<DailyUser> {
    return this.makeRequest<DailyUser>("/user");
  }

  async getActivities(
    includeArchivedActivities: boolean = true
  ): Promise<DailyActivity[]> {
    const params = new URLSearchParams({
      includeArchivedActivities: includeArchivedActivities.toString(),
    });
    return this.makeRequest<DailyActivity[]>(`/activities?${params}`);
  }

  async getSummary(
    start: string,
    end: string,
    includeArchivedActivities: boolean = true
  ): Promise<DailySummaryActivity[]> {
    const params = new URLSearchParams({
      start,
      end,
      includeArchivedActivities: includeArchivedActivities.toString(),
    });
    return this.makeRequest<DailySummaryActivity[]>(`/summary?${params}`);
  }

  async getTimesheet(
    start: string,
    end: string,
    includeArchivedActivities: boolean = true
  ): Promise<DailyTimesheetDay[]> {
    const params = new URLSearchParams({
      start,
      end,
      includeArchivedActivities: includeArchivedActivities.toString(),
    });
    return this.makeRequest<DailyTimesheetDay[]>(`/timesheet?${params}`);
  }

  async addActivities(
    activities: DailyNewActivity[],
    archiveExistingActivities: boolean = false
  ): Promise<DailyNewActivity[]> {
    const params = new URLSearchParams({
      archiveExistingActivities: archiveExistingActivities.toString(),
    });

    return this.makeRequest<DailyNewActivity[]>(`/activities?${params}`, {
      method: "POST",
      body: JSON.stringify(activities),
    });
  }
}
