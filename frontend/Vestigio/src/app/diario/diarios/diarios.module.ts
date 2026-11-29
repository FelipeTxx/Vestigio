import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular/lazy';
import { DiariosPage } from './diarios.page';
import { QuillSkeletonModule } from '../../shared/quill-skeleton';

@NgModule({
  imports: [CommonModule, IonicModule, QuillSkeletonModule],
  declarations: [DiariosPage],
  exports: [DiariosPage],
})
export class DiariosModule {}
