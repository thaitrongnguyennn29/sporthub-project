package com.sporthub.common.exception;

public class LoginBlockedException extends RuntimeException {

    public LoginBlockedException(String message) {
        super(message);
    }
}