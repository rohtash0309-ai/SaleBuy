
package com.salebuy.backend.service;

import com.salebuy.backend.entity.Shop;
import com.salebuy.backend.entity.User;
import com.salebuy.backend.entity.Role;
import com.salebuy.backend.repository.ShopRepository;
import com.salebuy.backend.repository.UserRepository;
import com.salebuy.backend.dto.NearbyShopResponse;

import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.ArrayList;
import java.util.Comparator;

@Service
public class ShopService {

    private final ShopRepository shopRepository;
    private final UserRepository userRepository;

    public ShopService(
            ShopRepository shopRepository,
            UserRepository userRepository) {

        this.shopRepository = shopRepository;
        this.userRepository = userRepository;
    }

    // Create a new shop for an active seller
    public Shop createShop(Shop shop, Long sellerId) {

        Optional<User> sellerOptional =
                userRepository.findById(sellerId);

        if (sellerOptional.isEmpty()) {
            return null;
        }

        User seller = sellerOptional.get();

        if (seller.getRole() != Role.SELLER || !seller.isActive()) {
            return null;
        }

        shop.setSeller(seller);

        return shopRepository.save(shop);
    }

    // Get shop using Seller ID
    public Optional<Shop> getShopBySellerId(Long sellerId) {

        Optional<User> sellerOptional =
                userRepository.findById(sellerId);

        if (sellerOptional.isEmpty()) {
            return Optional.empty();
        }

        User seller = sellerOptional.get();

        if (!seller.isActive()) {
            return Optional.empty();
        }

        return shopRepository.findBySeller(seller)
                .filter(shop -> shop.isActive());
    }

    // Get shop using Shop ID
    public Optional<Shop> getShopByShopId(String shopId) {

        return shopRepository.findByShopId(shopId)
                .filter(shop -> shop.isActive())
                .filter(shop ->
                        shop.getSeller() == null
                                || shop.getSeller().isActive()
                );
    }

    // Check whether Shop ID already exists
    public boolean shopIdExists(String shopId) {

        return shopRepository.existsByShopId(shopId);
    }

  // Update existing shop
public Optional<Shop> updateShop(
        String shopId,
        Shop updatedShop) {

    Optional<Shop> shopOptional =
            shopRepository.findByShopId(shopId);

    if (shopOptional.isEmpty()) {
        return Optional.empty();
    }

    Shop shop = shopOptional.get();

    shop.setShopName(updatedShop.getShopName());
    shop.setCategory(updatedShop.getCategory());
    shop.setAddress(updatedShop.getAddress());
    shop.setCity(updatedShop.getCity());
    shop.setPhone(updatedShop.getPhone());

    // Update shop location
   // Update coordinates only when supplied
if (updatedShop.getLatitude() != null) {
    shop.setLatitude(updatedShop.getLatitude());
}

if (updatedShop.getLongitude() != null) {
    shop.setLongitude(updatedShop.getLongitude());
}

    // Update customization fields only when supplied
    if (updatedShop.getDescription() != null) {
        shop.setDescription(updatedShop.getDescription());
    }

    if (updatedShop.getLogoUrl() != null) {
        shop.setLogoUrl(updatedShop.getLogoUrl());
    }

    if (updatedShop.getBannerUrl() != null) {
        shop.setBannerUrl(updatedShop.getBannerUrl());
    }

    return Optional.of(shopRepository.save(shop));
}

    // Find nearby active shops and return DTO responses
    public List<NearbyShopResponse> getNearbyShops(
            double latitude,
            double longitude,
            double radius) {

        // Validate coordinates and radius
        if (!Double.isFinite(latitude)
                || !Double.isFinite(longitude)
                || !Double.isFinite(radius)
                || latitude < -90
                || latitude > 90
                || longitude < -180
                || longitude > 180
                || radius <= 0
                || radius > 100) {

            throw new IllegalArgumentException(
                    "Invalid location or search radius"
            );
        }

        List<NearbyShopResponse> nearbyShops = new ArrayList<>();

        // Get all active shops
        List<Shop> allShops = shopRepository.findByActive(true);

        for (Shop shop : allShops) {

            // Skip shops without coordinates
            if (shop.getLatitude() == null
                    || shop.getLongitude() == null) {
                continue;
            }

            // Skip shops belonging to inactive sellers
            if (shop.getSeller() != null
                    && !shop.getSeller().isActive()) {
                continue;
            }

            // Calculate distance from customer to shop
            double distance = calculateDistance(
                    latitude,
                    longitude,
                    shop.getLatitude(),
                    shop.getLongitude()
            );

            // Include only shops within selected radius
            if (distance <= radius) {

                NearbyShopResponse response =
                        new NearbyShopResponse(
                                shop.getId(),
                                shop.getShopName(),
                                shop.getShopId(),
                                shop.getCategory(),
                                shop.getAddress(),
                                shop.getCity(),
                                shop.getPhone(),
                                shop.getLatitude(),
                                shop.getLongitude(),
                                Math.round(distance * 100.0) / 100.0
                        );

                nearbyShops.add(response);
            }
        }

        // Show nearest shops first
        nearbyShops.sort(
                Comparator.comparingDouble(
                        NearbyShopResponse::getDistanceKm
                )
        );

        return nearbyShops;
    }


    // Get all active shops for public SaleBuy homepage
   
// Get all active shops for public SaleBuy homepage
public List<Shop> getPublicShops() {

    return shopRepository.findByActive(true)
            .stream()
            .filter(shop -> shop.getSeller() == null
                    || shop.getSeller().isActive())
            .toList();
}



    // Calculate distance using Haversine formula
    private double calculateDistance(
            double lat1,
            double lon1,
            double lat2,
            double lon2) {

        final double EARTH_RADIUS = 6371;

        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);

        double a =
                Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1))
                * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2)
                * Math.sin(lonDistance / 2);

        double c = 2 * Math.atan2(
                Math.sqrt(a),
                Math.sqrt(1 - a)
        );

        return EARTH_RADIUS * c;
    }
}
