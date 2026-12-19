import {ShippingComponent} from './features/shipping/shipping.component';
import {EvaluationComponent} from './features/evaluation/evaluation.component';
import {AdminComponent} from './features/admin/admin.component';
import {inject} from '@angular/core';
import {AuthService} from './core/auth.service';
import {SalesComponent} from './features/sales/sales.component';
import {ServiceComponent} from './features/sales/service.component';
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
  {path:'',pathMatch:'full',component:AdminComponent,canMatch:[()=>inject(AuthService).hasRole('Admin')],data:{home:true}},
  {path:'projects',pathMatch:'full',component:AdminComponent,canMatch:[()=>inject(AuthService).hasRole('Admin')]},
  {path:'admin/evaluation',component:AdminComponent,canActivate:[roleGuard(['Admin'])],data:{purpose:'Evaluation'}},
  {path:'admin/formulas',component:AdminComponent,canActivate:[roleGuard(['Admin'])],data:{purpose:'Formula Manager'}},
  {path:'admin/samples',component:AdminComponent,canActivate:[roleGuard(['Admin'])],data:{purpose:'Sample Manager'}},
  {path:'',pathMatch:'full',component:SalesComponent,canMatch:[()=>inject(AuthService).user()?.roles.join() === 'Sales']},
  {path:'',pathMatch:'full',component:EvaluationComponent,canMatch:[()=>inject(AuthService).hasRole('Evaluator')],data:{home:true}},
  {path:'evaluation',component:EvaluationComponent,canActivate:[roleGuard(['Evaluator'])]},
  {path:'',pathMatch:'full',component:ShippingComponent,canMatch:[()=>inject(AuthService).hasRole('Shipper','Sampler')]},
  {path:'',pathMatch:'full',component:HomeComponent},
  {path:'queue',canActivate:[roleGuard(['Admin','Evaluator','Perfumer','Shipper','Sampler'])],component:QueueComponent},
  {path:'projects',component:HomeComponent,data:{title:'Projects'}},
  {path:'projects/new',component:NewProjectComponent,canActivate:[roleGuard(['Sales','Admin'])]},
  {path:'projects/:id',component:ProjectDetailComponent},
  {path:'projects/:id/allocation',component:AllocationComponent,canActivate:[roleGuard(['Admin'])]},
  {path:'projects/:id/evaluation',component:EvaluationComponent,canActivate:[roleGuard(['Evaluator'])]},
  {path:'projects/:id/formula',component:ProjectDetailComponent,canActivate:[roleGuard(['Perfumer'])]},
  {path:'samples',component:QueueComponent,canActivate:[roleGuard(['Shipper','Sampler'])]},
  {path:'customers',component:CustomersComponent},
  {path:'notes',component:ToolsComponent,data:{title:'Notes'}},
  {path:'settings',component:ToolsComponent,data:{title:'Settings'}},
  {path:'messages',component:MessagesComponent},
  {path:'collection',component:CollectionComponent,canActivate:[roleGuard(['Evaluator','Perfumer','Admin'])],data:{title:'Collection'}},
  {path:'customer-service',component:ServiceComponent,canActivate:[roleGuard(['Sales','Admin'])],data:{title:'Customer Service'}},
  {path:'shipping',component:ShippingComponent,canMatch:[()=>inject(AuthService).hasRole('Shipper')]},
  {path:'sample-manager',component:ShippingComponent,canActivate:[roleGuard(['Sampler'])],data:{sampling:true}},
  {path:'shipping',canActivate:[roleGuard(['Shipper','Admin'])],component:HomeComponent,data:{title:'Shipping Manager'}},
  {path:'dashboard',component:HomeComponent,data:{title:'Dashboard'}},
  {path:'reports',component:ToolsComponent,data:{title:'Reports'}},
  {path:'application-manager',canActivate:[roleGuard(['Admin'])],component:PlaceholderComponent,data:{title:'Application Manager'}},
  {path:'inventory',canActivate:[roleGuard(['Admin'])],component:PlaceholderComponent,data:{title:'Inventory Manager'}},
  {path:'maintenance',component:ToolsComponent,data:{title:'Maintenance'}},
 ]}, {path:'**',redirectTo:''}
];
