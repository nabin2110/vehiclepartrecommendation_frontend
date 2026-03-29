import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild } from '@angular/core';
import { debounce, debounceTime, fromEvent, map, Subject, takeUntil } from 'rxjs';
import { MatFormField, MatLabel, MatSuffix } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { MatIcon } from "@angular/material/icon";

@Component({
  selector: 'app-search-bar',
  imports: [MatFormField, MatLabel, MatInput, MatIcon, MatSuffix],
  templateUrl: './search-bar.html',
  styleUrl: './search-bar.scss',
})
export class SearchBar implements AfterViewInit,OnDestroy{

  //props
  @Input() searchQuery = "";
  @Output() onChange = new EventEmitter();
  @ViewChild('search') searchItem !:ElementRef;
  private destroy$ = new Subject<void>();


  ngAfterViewInit(): void {
    fromEvent(this.searchItem.nativeElement,'input')
    .pipe(
      map((event:any)=> event.target.value),
      debounceTime(500),
      takeUntil(this.destroy$)
    )
    .subscribe((value)=>{
      this.onChange.emit(value)
    })
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
