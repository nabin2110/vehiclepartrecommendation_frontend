import {
  Component, OnInit,
  ViewChild, AfterViewInit
} from '@angular/core';
import { MatButtonModule }              from '@angular/material/button';
import { MatPaginatorModule,
         MatPaginator, PageEvent }      from '@angular/material/paginator';
import { MatSortModule,
         MatSort, Sort }                from '@angular/material/sort';
import { MatTableModule }               from '@angular/material/table';
import { MatTooltipModule }             from '@angular/material/tooltip';
import { RouterLink }                   from '@angular/router';
import { CategoryService }              from './services/category';
import { finalize }                     from 'rxjs';
import { environment } from 'environments/environment';
import { MatIcon } from "@angular/material/icon";
import { SearchBar } from "core/shared/search-bar/search-bar";

@Component({
  selector:    'app-category',
  standalone:  true,
  imports: [
    RouterLink,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatTooltipModule,
    MatIcon,
    SearchBar
],
  templateUrl: './category.html',
  styleUrl:    './category.scss',
})
export class Category implements OnInit {

  //table properties
  displayedColumns = ['image', 'name', 'actions'];
  categories:       any[]    = [];
  tableLoading      = false;
  perPage           = 10;
  currentPage       = 1;
  totalRecord       = 0;
  skeletonRows      = Array(5);
  storageUrl:string = environment.storageUrl;
  sort:{order_by:string;sort_order: "desc" | "asc";} = {order_by:'created_at',sort_order:'desc'};
  searchQuery:string = "";

  constructor(private readonly _categoryService: CategoryService) {}

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.tableLoading = true;

    const params: any = {
      perPage:  this.perPage,
      page:     this.currentPage,
      ...this.sort
    };

    if(this.searchQuery.trim() !== ""){
      params.search = this.searchQuery.trim();
    }

    this._categoryService.getCategories(params)
      .pipe(
        finalize(() => {
          this.tableLoading = false;
        })
      )
      .subscribe((resp: any) => {
        if (resp.success) {
          this.categories  = resp.data.data;
          this.currentPage = resp.data.current_page;
          this.totalRecord = resp.data.total;
        }
      });
  }

  onPageChange(event: PageEvent): void {
    this.perPage     = event.pageSize;
    this.currentPage = event.pageIndex + 1;
    this.loadCategories();
  }

  onDelete(row: any): void {}

  onSort(event: any): void {
    if (!event.direction) {
      this.sort = {
        order_by:   'created_at',
        sort_order: 'desc',
      };
    } else {
      this.sort = {
        order_by:   event.active,
        sort_order: event.direction,
      };
    }

    this.currentPage = 1;
    this.loadCategories();
  }

  onSearch(search:string){
    this.searchQuery = search;
    this.loadCategories();
  }
}