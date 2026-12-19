import {ToolsComponent} from './features/workspace/tools.component';
import {CustomersComponent} from './features/workspace/customers.component';
import { Routes } from '@angular/router';
import { authenticated, roleGuard } from './core/auth.guard';
import { LoginComponent } from './features/login/login.component';
import { ShellComponent } from './layout/shell.component';
import { HomeComponent } from './features/home/home.component';
import { QueueComponent } from './features/my-queue/queue.component';
import { CollectionComponent } from './features/projects/collection.component';
import { NewProjectComponent } from './features/projects/new-project.component';
import { ProjectDetailComponent } from './features/projects/project-detail.component';
import { AllocationComponent } from './features/projects/allocation.component';
import { MessagesComponent } from './features/messages/messages.component';
import { PlaceholderComponent } from './features/placeholder/placeholder.component';
export const routes: Routes = [
 {path:'login',component:LoginComponent},
 {path:'',component:ShellComponent,canActivate:[authenticated],children:[
  {path:'',component:HomeComponent},
  {path:'queue',component:QueueComponent},
  {path:'projects',component:HomeComponent,data:{title:'Projects'}},
  {path:'projects/new',component:NewProjectComponent,canActivate:[roleGuard(['Sales'])]},
  {path:'projects/:id',component:ProjectDetailComponent},
  {path:'projects/:id/allocation',component:AllocationComponent,canActivate:[roleGuard(['Admin'])]},
  {path:'projects/:id/evaluation',component:ProjectDetailComponent,canActivate:[roleGuard(['Evaluator'])]},
  {path:'projects/:id/formula',component:ProjectDetailComponent,canActivate:[roleGuard(['Perfumer'])]},
  {path:'samples',component:QueueComponent,canActivate:[roleGuard(['Shipper','Sampler'])]},
  {path:'customers',component:CustomersComponent},
  {path:'notes',component:ToolsComponent,data:{title:'Notes'}},
  {path:'settings',component:ToolsComponent,data:{title:'Settings'}},
  {path:'messages',component:MessagesComponent},
  {path:'collection',component:CollectionComponent,canActivate:[roleGuard(['Evaluator','Perfumer','Admin'])],data:{title:'Collection'}},
  {path:'customer-service',component:HomeComponent,data:{title:'Customer Service'}},
  {path:'shipping',component:HomeComponent,data:{title:'Shipping Manager'}},
  {path:'dashboard',component:HomeComponent,data:{title:'Dashboard'}},
  {path:'reports',component:ToolsComponent,data:{title:'Reports'}},
  {path:'application-manager',component:PlaceholderComponent,data:{title:'Application Manager'}},
  {path:'inventory',component:PlaceholderComponent,data:{title:'Inventory Manager'}},
  {path:'maintenance',component:ToolsComponent,data:{title:'Maintenance'}},
 ]}, {path:'**',redirectTo:''}
];
