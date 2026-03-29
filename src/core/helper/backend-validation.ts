import { FormGroup } from "@angular/forms";

export function setBackendValidationMessage(formGroup:FormGroup,errorMessage:{[formControlName:string]:string[]}){
    Object.keys(errorMessage).forEach(formControlName =>{
        let ctrl = formGroup.get(formControlName);
        ctrl?.setErrors({
            message:errorMessage[formControlName].join('\n')
        })
    })
}