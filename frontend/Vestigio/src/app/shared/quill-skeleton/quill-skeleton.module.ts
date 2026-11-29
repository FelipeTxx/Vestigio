import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { QuillSkeletonComponent } from './quill-skeleton.component';
import { QuillTextDirective } from './quill-text.directive';

@NgModule({
  declarations: [QuillSkeletonComponent, QuillTextDirective],
  imports: [CommonModule],
  exports: [QuillSkeletonComponent, QuillTextDirective],
})
export class QuillSkeletonModule {}
