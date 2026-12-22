package com.sporthub.owner.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class SaveSubFieldRequest {

    @NotBlank(message = "Tên sân con không được để trống.")
    @Size(min = 2, max = 50, message = "Tên sân con từ 2 đến 50 ký tự.")
    private String name;

    @NotBlank(message = "Loại sân không được để trống.")
    @Pattern(regexp = "Sân 5|Sân 7|Sân 11", message = "Loại sân chỉ gồm: Sân 5, Sân 7 hoặc Sân 11.")
    private String fieldType;

    @Pattern(regexp = "ACTIVE|MAINTENANCE", message = "Trạng thái sân con phải là ACTIVE hoặc MAINTENANCE.")
    private String status = "ACTIVE";

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getFieldType() { return fieldType; }
    public void setFieldType(String fieldType) { this.fieldType = fieldType; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
