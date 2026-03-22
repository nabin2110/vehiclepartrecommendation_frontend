import { Component, Input } from '@angular/core';
import { AbstractControl, FormControl } from '@angular/forms';
import { MatError } from "@angular/material/form-field";

@Component({
  selector: 'app-validation-error',
  imports: [MatError],
  templateUrl: './validation-error.html',
  styleUrl: './validation-error.scss',
})
export class ValidationError {

  @Input() control!: AbstractControl | null;
  @Input() fieldName: string = 'This field';

  get errorMessage(): string | null {
    if (!this.control || !this.control.errors || !this.control.touched) {
      return null;
    }

    const errors = this.control.errors;

    if (errors['required']) {
      return `${this.fieldName} is required`;
    }

    if (errors['maxLength']) {
      return `${this.fieldName} length exceeded`;
    }

    if (errors['minLength']) {
      return `${this.fieldName} length is too short`;
    }

    if (errors['pattern']) {
      return `${this.fieldName} is invalid`;
    }

    if (errors['message']) {
      return errors['message'];
    }

    return null;
  }
}