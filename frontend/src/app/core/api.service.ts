import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Project, NewProject } from './models';
@Injectable({providedIn:'root'})
export class ApiService {
  private http=inject(HttpClient);
  lookups(){return this.http.get("/api/lookups");}
  projects(){return this.http.get<Project[]>('/api/projects');}
  queue(){return this.http.get<Project[]>('/api/queue');}
  project(id:number){return this.http.get<Project>(`/api/projects/${id}`);}
  createProject(project:NewProject){return this.http.post<{id:number}>('/api/projects',project);}
  allocate(id:number,data:any){return this.http.put(`/api/projects/${id}/allocation`,data);}
  start(id:number){return this.http.post(`/api/projects/${id}/start`,{});}
  collection(query=''){return this.http.get<any[]>('/api/collection',{params:new HttpParams().set('query',query)});}
  messages(){return this.http.get<any[]>('/api/messages');}
}
