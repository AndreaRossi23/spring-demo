import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { Product, ProductRequest } from '../../core/models/product.models';
import { toUiError } from '../../core/utils/http-error';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './products.component.html'
})
export class ProductsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly productsApi = inject(ProductService);
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly currentYear = new Date().getFullYear();
  readonly products = signal<Product[]>([]);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly dialogOpen = signal(false);
  readonly editingProduct = signal<Product | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);

  readonly filteredProducts = computed(() => {
    const term = this.search().trim().toLocaleLowerCase();
    if (!term) return this.products();
    return this.products().filter(product =>
      [product.name, product.category, product.brand ?? '', product.description ?? '']
        .some(value => value.toLocaleLowerCase().includes(term))
    );
  });
  readonly categoryCount = computed(() => new Set(this.products().map(product => product.category)).size);
  readonly totalValue = computed(() => this.products().reduce((total, product) => total + Number(product.price), 0));

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    description: [''],
    price: [0.01, [Validators.required, Validators.min(0.01)]],
    category: ['', [Validators.required, Validators.maxLength(80)]],
    brand: ['']
  });

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.error.set(null);
    this.productsApi.findAll().subscribe({
      next: products => {
        this.products.set(products);
        this.loading.set(false);
      },
      error: error => {
        this.error.set(toUiError(error, 'Impossibile caricare i prodotti.'));
        this.loading.set(false);
      }
    });
  }

  updateSearch(event: Event): void {
    this.search.set((event.target as HTMLInputElement).value);
  }

  openCreateDialog(): void {
    this.editingProduct.set(null);
    this.form.reset({ name: '', description: '', price: 0.01, category: '', brand: '' });
    this.error.set(null);
    this.dialogOpen.set(true);
  }

  openEditDialog(product: Product): void {
    this.editingProduct.set(product);
    this.form.reset({
      name: product.name,
      description: product.description ?? '',
      price: Number(product.price),
      category: product.category,
      brand: product.brand ?? ''
    });
    this.error.set(null);
    this.dialogOpen.set(true);
  }

  closeDialog(): void {
    if (this.saving()) return;
    this.dialogOpen.set(false);
    this.editingProduct.set(null);
  }

  saveProduct(): void {
    this.error.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const request: ProductRequest = {
      name: values.name.trim(),
      description: values.description.trim(),
      price: Number(values.price),
      category: values.category.trim(),
      brand: values.brand.trim()
    };
    const current = this.editingProduct();
    const operation = current
      ? this.productsApi.update(current.id, request)
      : this.productsApi.create(request);

    this.saving.set(true);
    operation.subscribe({
      next: () => {
        this.notice.set(current ? 'Prodotto aggiornato.' : 'Prodotto creato.');
        this.dialogOpen.set(false);
        this.editingProduct.set(null);
        this.saving.set(false);
        this.loadProducts();
      },
      error: error => {
        this.error.set(toUiError(error, 'Salvataggio non riuscito.'));
        this.saving.set(false);
      }
    });
  }

  deleteProduct(product: Product): void {
    const confirmed = window.confirm(`Vuoi eliminare il prodotto "${product.name}"?`);
    if (!confirmed) return;

    this.notice.set(null);
    this.productsApi.delete(product.id).subscribe({
      next: () => {
        this.notice.set(`Prodotto "${product.name}" eliminato.`);
        this.loadProducts();
      },
      error: error => this.error.set(toUiError(error, 'Eliminazione non riuscita.'))
    });
  }

  formatPrice(value: number): string {
    return new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(value);
  }

  logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/login');
  }
}
