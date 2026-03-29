import { FormControl, FormGroup } from '@angular/forms';

export function formGroupToFormData(formGroup:FormGroup):FormData{
  const formData = new FormData();
  Object.keys(formGroup.controls).forEach((key)=>{
    const control = formGroup.get(key);
    if(control instanceof FormControl){
      const value = control.value;
      if(value == null || value == undefined){
        formData.append(key,'');
      }else if(value instanceof File){
        formData.append(key,value,value.name);
      }else{
        formData.append(key,value);
      }
    }
  });

  return formData;
}
