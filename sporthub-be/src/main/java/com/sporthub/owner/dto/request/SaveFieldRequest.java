package com.sporthub.owner.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class SaveFieldRequest {

    @NotBlank(message = "Tên cơ sở sân bóng không được để trống.")
    @Size(min = 3, max = 150, message = "Tên cơ sở từ 3 đến 150 ký tự.")
    private String name;

    @NotBlank(message = "Địa chỉ đường không được để trống.")
    @Size(max = 200, message = "Địa chỉ đường tối đa 200 ký tự.")
    private String streetAddress;

    @NotBlank(message = "Phường/Xã không được để trống.")
    @Size(max = 100, message = "Phường/Xã tối đa 100 ký tự.")
    private String ward;

    @Size(max = 100, message = "Thành phố tối đa 100 ký tự.")
    private String city = "TP.HCM";

    @Size(max = 100, message = "Khu vực cũ tối đa 100 ký tự.")
    private String legacyArea;

    @NotBlank(message = "Số điện thoại hotline không được để trống.")
    @Pattern(
            regexp = "^0[0-9]{8,10}$",
            message = "Số điện thoại không hợp lệ (gồm 9 đến 11 chữ số, bắt đầu bằng 0)."
    )
    private String phone;

    @Size(max = 500, message = "Đường dẫn ảnh bìa tối đa 500 ký tự.")
    private String coverImage;

    @Size(max = 500, message = "Đường dẫn Google Maps tối đa 500 ký tự.")
    private String googleMapsUrl;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getStreetAddress() { return streetAddress; }
    public void setStreetAddress(String streetAddress) { this.streetAddress = streetAddress; }

    public String getWard() { return ward; }
    public void setWard(String ward) { this.ward = ward; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getLegacyArea() { return legacyArea; }
    public void setLegacyArea(String legacyArea) { this.legacyArea = legacyArea; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getCoverImage() { return coverImage; }
    public void setCoverImage(String coverImage) { this.coverImage = coverImage; }

    public String getGoogleMapsUrl() { return googleMapsUrl; }
    public void setGoogleMapsUrl(String googleMapsUrl) { this.googleMapsUrl = googleMapsUrl; }
}
