import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CategoryModel } from 'core/models/category-model';
import { environment } from 'environments/environment';

@Injectable({
  providedIn: 'root',
})
export class CategoryService {
  
  readonly baseURL = environment.apiUrl;

  constructor(
    private readonly _http:HttpClient
  ){}


  store(payload:FormData){
    return this._http.post(this.baseURL + '/categories',payload,{
      withCredentials:true
    });
  }

  getCategories(params:any){
    return this._http.get(this.baseURL + '/categories',{
      params,
      withCredentials:true
    })
  }

}
