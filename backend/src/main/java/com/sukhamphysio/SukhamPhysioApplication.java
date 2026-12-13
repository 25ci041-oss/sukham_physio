package com.sukhamphysio;

import jakarta.annotation.PostConstruct;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.util.TimeZone;

@SpringBootApplication
public class SukhamPhysioApplication {

    public static final String CLINIC_TIMEZONE = "Asia/Kolkata";

    public static void main(String[] args) {
        TimeZone.setDefault(TimeZone.getTimeZone(CLINIC_TIMEZONE));
        SpringApplication.run(SukhamPhysioApplication.class, args);
    }

    @PostConstruct
    public void initTimezone() {
        TimeZone.setDefault(TimeZone.getTimeZone(CLINIC_TIMEZONE));
    }
}
