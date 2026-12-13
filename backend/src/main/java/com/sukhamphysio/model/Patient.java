package com.sukhamphysio.model;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "patients")
public class Patient {

    public enum TreatmentStatus {
        GENERAL, IN_REHAB, COMPLETED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, unique = true, length = 15)
    private String phone;

    @Enumerated(EnumType.STRING)
    @Column(name = "treatment_status", nullable = false, length = 20)
    private TreatmentStatus treatmentStatus = TreatmentStatus.GENERAL;

    @Column(name = "rehab_start_date")
    private LocalDate rehabStartDate;

    @Column(name = "rehab_completed_date")
    private LocalDate rehabCompletedDate;

    @Column(name = "rehab_plan", length = 200)
    private String rehabPlan;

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
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public TreatmentStatus getTreatmentStatus() { return treatmentStatus; }
    public void setTreatmentStatus(TreatmentStatus treatmentStatus) { this.treatmentStatus = treatmentStatus; }
    public LocalDate getRehabStartDate() { return rehabStartDate; }
    public void setRehabStartDate(LocalDate rehabStartDate) { this.rehabStartDate = rehabStartDate; }
    public LocalDate getRehabCompletedDate() { return rehabCompletedDate; }
    public void setRehabCompletedDate(LocalDate rehabCompletedDate) { this.rehabCompletedDate = rehabCompletedDate; }
    public String getRehabPlan() { return rehabPlan; }
    public void setRehabPlan(String rehabPlan) { this.rehabPlan = rehabPlan; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
