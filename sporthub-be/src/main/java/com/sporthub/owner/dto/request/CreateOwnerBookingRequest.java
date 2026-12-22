package com.sporthub.owner.dto.request;

import com.sporthub.booking.dto.CreateBookingRequest;

public class CreateOwnerBookingRequest extends CreateBookingRequest {

    // true = khách đã trả tiền mặt ngay lúc đặt; false = thu sau tại sân (UNPAID)
    private Boolean markPaidNow = false;

    public Boolean getMarkPaidNow() { return markPaidNow; }
    public void setMarkPaidNow(Boolean markPaidNow) { this.markPaidNow = markPaidNow; }
}
