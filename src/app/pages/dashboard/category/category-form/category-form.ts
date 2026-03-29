import { Component, OnInit, signal } from '@angular/core';
import {
  FormBuilder, FormGroup,
  ReactiveFormsModule, Validators
} from '@angular/forms';
import { Router, RouterLink }            from '@angular/router';
import { MatButtonModule }       from '@angular/material/button';
import { MatFormFieldModule }    from '@angular/material/form-field';
import { MatInputModule }        from '@angular/material/input';
import { MatIconModule }         from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ValidationError } from "core/shared/validation-error/validation-error";
import { CategoryService } from '../services/category';
import { catchError, finalize, of } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { setBackendValidationMessage } from 'core/helper/backend-validation';
import { formGroupToFormData } from 'core/helper/form-to-formdata';

@Component({
  selector:    'app-category-form',
  standalone:  true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    MatProgressSpinnerModule,
    ValidationError
],
  templateUrl: './category-form.html',
  styleUrl:    './category-form.scss',
})
export class CategoryForm implements OnInit {

  categoryForm!: FormGroup;
  isLoading     = signal(false);
  previewUrl    = signal<string | null>(null);
  selectedFile  = signal<File | null>(null);
  isDragging    = signal(false);

  constructor(
    private readonly _fb: FormBuilder,
    private readonly _categoryService:CategoryService,
    private readonly _snackBar:MatSnackBar,
    private readonly _router:Router
  ) {}

  ngOnInit(): void {
    this.categoryForm = this._fb.group({
      name:      ['', [Validators.required, Validators.maxLength(100)]],
      image_url: [''],
    });
  }

  get name() { return this.categoryForm.get('name')!; }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.handleFile(file);
  }

  onDragOver(e: DragEvent): void  { e.preventDefault(); this.isDragging.set(true);  }
  onDragLeave(e: DragEvent): void { e.preventDefault(); this.isDragging.set(false); }
  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
    const file = e.dataTransfer?.files[0];
    if (file) this.handleFile(file);
  }

  private handleFile(file: File): void {
    this.selectedFile.set(file);
    const reader = new FileReader();
    reader.onload = (e) => this.previewUrl.set(e.target?.result as string);
    reader.readAsDataURL(file);
  }

  removeImage(): void {
    this.selectedFile.set(null);
    this.previewUrl.set(null);
  }

  onSubmit(): void {
    if (this.categoryForm.invalid) {
      this.categoryForm.markAllAsTouched();
      return;
    }
    this.isLoading.set(true);
    let payload = formGroupToFormData(this.categoryForm);
    if (this.selectedFile()) {
      payload.append('image_file', this.selectedFile()!);
    }
    this._categoryService.store(payload)
    .pipe(
      finalize(()=>{this.isLoading.set(false)}),
      catchError((err)=>{
        if(err.status == 422){
          setBackendValidationMessage(this.categoryForm,err.error?.errors)
        }
        return of([]);
      })
    )
    .subscribe((resp:any)=>{
      if(resp.success){
        this._snackBar.open('Saved successfully', 'Close', {
          duration: 3000,
          horizontalPosition:'right',
          verticalPosition:'top'
        });
        this._router.navigateByUrl('/dashboard/categories');
      }
    })
  }
}