package com.salebuy.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String productName;

    private String description;

    private double price;

    private int stock;

    private String category;

    private String imageUrl;

    private boolean available = true;
    @Column(nullable = false)
private boolean featured = false;

@Column(name = "featured_order")
private Integer featuredOrder = 0;

    @ManyToOne
    @JoinColumn(name = "shop_id")
    private Shop shop;

    public Product() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getProductName() {
        return productName;
    }

    public void setProductName(String productName) {
        this.productName = productName;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public double getPrice() {
        return price;
    }

    public void setPrice(double price) {
        this.price = price;
    }

    public int getStock() {
        return stock;
    }

    public void setStock(int stock) {
        this.stock = stock;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }


    public boolean isFeatured() {
    return featured;
}

public void setFeatured(boolean featured) {
    this.featured = featured;
}

public Integer getFeaturedOrder() {
    return featuredOrder;
}

public void setFeaturedOrder(Integer featuredOrder) {
    this.featuredOrder = featuredOrder;
}

    public Shop getShop() {
        return shop;
    }

    public void setShop(Shop shop) {
        this.shop = shop;
    }
}