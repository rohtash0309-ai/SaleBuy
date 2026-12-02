
package com.salebuy.backend.dto;

public class NearbyShopResponse {

    private Long id;
    private String shopName;
    private String shopId;
    private String category;
    private String address;
    private String city;
    private String phone;
    private Double latitude;
    private Double longitude;
    private Double distanceKm;

    public NearbyShopResponse(
            Long id,
            String shopName,
            String shopId,
            String category,
            String address,
            String city,
            String phone,
            Double latitude,
            Double longitude,
            Double distanceKm) {

        this.id = id;
        this.shopName = shopName;
        this.shopId = shopId;
        this.category = category;
        this.address = address;
        this.city = city;
        this.phone = phone;
        this.latitude = latitude;
        this.longitude = longitude;
        this.distanceKm = distanceKm;
    }

    public Long getId() { return id; }
    public String getShopName() { return shopName; }
    public String getShopId() { return shopId; }
    public String getCategory() { return category; }
    public String getAddress() { return address; }
    public String getCity() { return city; }
    public String getPhone() { return phone; }
    public Double getLatitude() { return latitude; }
    public Double getLongitude() { return longitude; }
    public Double getDistanceKm() { return distanceKm; }
}
