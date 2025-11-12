import { LightningElement, track, wire } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import getProductsWithPdfThumbnails from '@salesforce/apex/ProductController.getProductsWithPdfThumbnails';
import getAvailablePresses from '@salesforce/apex/ProductController.getAvailablePresses';

export default class ProductListWithPdf extends NavigationMixin(LightningElement) {
    @track products = [];
    @track searchKey = '';
    @track selectedPress = '';
    @track pressOptions = [];
    @track pageNumbers = [];
    
    // Dimension and Tolerance filters
    @track dimension1 = '';
    @track dimension2 = '';
    @track dimension3 = '';
    @track tolerance1 = '';
    @track tolerance2 = '';
    @track tolerance3 = '';
    
    // Pagination properties
    @track currentPage = 1;
    @track pageSize = 250;
    @track totalRecords = 0;
    @track totalPages = 0;
    
    // Page size options
    pageSizeOptions = [
        { label: '100', value: 100 },
        { label: '250', value: 250 },
        { label: '500', value: 500 }
    ];

    connectedCallback() {
        this.loadPressOptions();
        this.loadProducts();
    }

    async loadPressOptions() {
        try {
            const data = await getAvailablePresses();
            this.pressOptions = [{ label: 'All', value: '' }, ...data.map(v => ({ label: v, value: v }))];
        } catch (e) {
            console.error('Error fetching press options:', e);
        }
    }

    async loadProducts() {
        try {
            const response = await getProductsWithPdfThumbnails({
                pageNumber: this.currentPage,
                pageSize: this.pageSize,
                searchKey: this.searchKey,
                selectedPress: this.selectedPress,
                dimension1: this.dimension1,
                dimension2: this.dimension2,
                dimension3: this.dimension3,
                tolerance1: this.tolerance1,
                tolerance2: this.tolerance2,
                tolerance3: this.tolerance3
            });

            // Add record URLs to each product
            this.products = response.records.map(product => ({
                ...product,
                recordUrl: '/lightning/r/Product2/' + product.productId + '/view'
            }));

            this.totalRecords = response.totalRecords;
            this.totalPages = response.totalPages;
            this.updatePagination();
        } catch (e) {
            console.error('Error fetching products:', e);
            this.products = [];
            this.totalRecords = 0;
            this.totalPages = 0;
        }
    }

    // Handle navigation to product record
    handleNavigation(event) {
        event.preventDefault();
        const productId = event.currentTarget.dataset.id;
        
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: productId,
                objectApiName: 'Product2',
                actionName: 'view'
            }
        });
    }

    // Search handlers
    handleSearchKeyChange(event) {
        this.searchKey = event.target.value;
    }

    handlePressChange(event) {
        this.selectedPress = event.detail.value;
    }

    // Dimension handlers
    handleDimension1Change(event) {
        this.dimension1 = event.target.value;
    }

    handleDimension2Change(event) {
        this.dimension2 = event.target.value;
    }

    handleDimension3Change(event) {
        this.dimension3 = event.target.value;
    }

    // Tolerance handlers
    handleTolerance1Change(event) {
        this.tolerance1 = event.target.value;
    }

    handleTolerance2Change(event) {
        this.tolerance2 = event.target.value;
    }

    handleTolerance3Change(event) {
        this.tolerance3 = event.target.value;
    }

    // Apply all filters
    handleApplyFilters() {
        this.currentPage = 1;
        this.loadProducts();
    }

    // Clear all filters
    handleClearFilters() {
        this.searchKey = '';
        this.selectedPress = '';
        this.dimension1 = '';
        this.dimension2 = '';
        this.dimension3 = '';
        this.tolerance1 = '';
        this.tolerance2 = '';
        this.tolerance3 = '';
        this.currentPage = 1;
        this.loadProducts();
    }

    // Page size change
    handlePageSizeChange(event) {
        this.pageSize = parseInt(event.detail.value, 10);
        this.currentPage = 1;
        this.loadProducts();
    }

    // Page navigation handlers
    handlePreviousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.loadProducts();
        }
    }

    handleNextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.loadProducts();
        }
    }

    // Update pagination data
    updatePagination() {
        this.totalPages = Math.ceil(this.totalRecords / this.pageSize);
        
        if (this.currentPage > this.totalPages && this.totalPages > 0) {
            this.currentPage = this.totalPages;
        } else if (this.totalPages === 0) {
            this.currentPage = 1;
        }

        this.generatePageNumbers();
    }

    // Generate page numbers for pagination control
    generatePageNumbers() {
        const maxVisiblePages = 5;
        let startPage, endPage;

        if (this.totalPages <= maxVisiblePages) {
            startPage = 1;
            endPage = this.totalPages;
        } else {
            const maxPagesBeforeCurrent = Math.floor(maxVisiblePages / 2);
            const maxPagesAfterCurrent = Math.ceil(maxVisiblePages / 2) - 1;

            if (this.currentPage <= maxPagesBeforeCurrent) {
                startPage = 1;
                endPage = maxVisiblePages;
            } else if (this.currentPage + maxPagesAfterCurrent >= this.totalPages) {
                startPage = this.totalPages - maxVisiblePages + 1;
                endPage = this.totalPages;
            } else {
                startPage = this.currentPage - maxPagesBeforeCurrent;
                endPage = this.currentPage + maxPagesAfterCurrent;
            }
        }

        this.pageNumbers = Array.from({ length: (endPage - startPage) + 1 }, (_, i) => startPage + i);
    }

    // Getters for display information
    get currentPageStartRecord() {
        if (this.totalRecords === 0) return 0;
        return ((this.currentPage - 1) * this.pageSize) + 1;
    }

    get currentPageEndRecord() {
        return Math.min(this.currentPage * this.pageSize, this.totalRecords);
    }

    get isFirstPage() {
        return this.currentPage === 1;
    }

    get isLastPage() {
        return this.currentPage === this.totalPages;
    }

    get recordInfo() {
        if (this.totalRecords === 0) return 'No records';
        const start = (this.currentPage - 1) * this.pageSize + 1;
        const end = Math.min(this.currentPage * this.pageSize, this.totalRecords);
        return `Showing ${start}-${end} of ${this.totalRecords} records (Page ${this.currentPage} of ${this.totalPages})`;
    }
}