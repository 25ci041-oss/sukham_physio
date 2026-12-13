package com.sukhamphysio.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalTime;

@Entity
@Table(name = "clinic_settings")
public class ClinicSettings {

    @Id
    private Long id = 1L;

    @Column(name = "morning_start")
    private LocalTime morningStart;

    @Column(name = "morning_end")
    private LocalTime morningEnd;

    @Column(name = "evening_start")
    private LocalTime eveningStart;

    @Column(name = "evening_end")
    private LocalTime eveningEnd;

    @Column(name = "sunday_morning_start")
    private LocalTime sundayMorningStart;

    @Column(name = "sunday_morning_end")
    private LocalTime sundayMorningEnd;

    @Column(name = "block_minutes", nullable = false)
    private int blockMinutes = 15;

    @Column(name = "off_days", nullable = false, length = 100)
    private String offDays = "";

    @Column(name = "clinic_name", nullable = false, length = 120)
    private String clinicName = "SUKHAM Physio Care";

    @Column(nullable = false, length = 300)
    private String address;

    @Column(nullable = false, length = 20)
    private String phone;

    @Column(name = "maps_link", nullable = false, length = 500)
    private String mapsLink;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public LocalTime getMorningStart() { return morningStart; }
    public void setMorningStart(LocalTime morningStart) { this.morningStart = morningStart; }
    public LocalTime getMorningEnd() { return morningEnd; }
    public void setMorningEnd(LocalTime morningEnd) { this.morningEnd = morningEnd; }
    public LocalTime getEveningStart() { return eveningStart; }
    public void setEveningStart(LocalTime eveningStart) { this.eveningStart = eveningStart; }
    public LocalTime getEveningEnd() { return eveningEnd; }
    public void setEveningEnd(LocalTime eveningEnd) { this.eveningEnd = eveningEnd; }
    public LocalTime getSundayMorningStart() { return sundayMorningStart; }
    public void setSundayMorningStart(LocalTime sundayMorningStart) { this.sundayMorningStart = sundayMorningStart; }
    public LocalTime getSundayMorningEnd() { return sundayMorningEnd; }
    public void setSundayMorningEnd(LocalTime sundayMorningEnd) { this.sundayMorningEnd = sundayMorningEnd; }
    public int getBlockMinutes() { return blockMinutes; }
    public void setBlockMinutes(int blockMinutes) { this.blockMinutes = blockMinutes; }
    public String getOffDays() { return offDays; }
    public void setOffDays(String offDays) { this.offDays = offDays; }
    public String getClinicName() { return clinicName; }
    public void setClinicName(String clinicName) { this.clinicName = clinicName; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getMapsLink() { return mapsLink; }
    public void setMapsLink(String mapsLink) { this.mapsLink = mapsLink; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
