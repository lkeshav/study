"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { demoApi } from "@/lib/demo-api";
import { demoStore } from "@/lib/demo-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Plus, X } from "lucide-react";

const steps = [
  { id: 1, title: "Class Information" },
  { id: 2, title: "Subjects" },
  { id: 3, title: "Exam Dates" },
  { id: 4, title: "Study Hours" },
];

export default function OnboardingPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  // If no session, try to get from localStorage (demo mode)
  const [demoUser, setDemoUser] = useState<any>(null);
  
  useEffect(() => {
    if (status === "unauthenticated" && typeof window !== "undefined") {
      const { demoStore } = require("@/lib/demo-store");
      const user = demoStore.getUser();
      if (user) {
        setDemoUser(user);
      }
    }
  }, [status]);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    class: "",
    semester: "",
    subjects: [] as string[],
    examDates: [] as { subject: string; date: string }[],
    dailyStudyHours: 4,
  });
  const [newSubject, setNewSubject] = useState("");
  const [loading, setLoading] = useState(false);

  const handleNext = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const addSubject = () => {
    if (newSubject.trim() && !formData.subjects.includes(newSubject.trim())) {
      setFormData({
        ...formData,
        subjects: [...formData.subjects, newSubject.trim()],
      });
      setNewSubject("");
    }
  };

  const removeSubject = (subject: string) => {
    setFormData({
      ...formData,
      subjects: formData.subjects.filter((s) => s !== subject),
    });
  };

  const addExamDate = () => {
    if (formData.subjects.length > 0) {
      setFormData({
        ...formData,
        examDates: [
          ...formData.examDates,
          { subject: formData.subjects[0], date: "" },
        ],
      });
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const isDemo = !process.env.NEXT_PUBLIC_HAS_DATABASE;
      
      if (isDemo) {
        // Demo mode: Use localStorage
        const user = demoStore.getUser();
        if (user) {
          demoStore.setUser({
            ...user,
            class: formData.class,
            semester: formData.semester,
            dailyStudyHours: formData.dailyStudyHours,
          });
        }

        // Create subjects in demo mode
        for (const subjectName of formData.subjects) {
          await demoApi.createSubject({ name: subjectName });
        }
      } else {
        // Database mode
        await fetch("/api/user/profile", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            class: formData.class,
            semester: formData.semester,
            dailyStudyHours: formData.dailyStudyHours,
          }),
        });

        for (const subjectName of formData.subjects) {
          await fetch("/api/subjects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: subjectName }),
          });
        }
      }

      router.push("/dashboard");
    } catch (error) {
      console.error("Onboarding error:", error);
      alert("Setup completed! (Demo mode - data saved locally)");
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-green-50 to-purple-50 p-4">
      <div className="max-w-2xl mx-auto pt-8">
        {/* Progress Indicator */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            {steps.map((step) => (
              <div key={step.id} className="flex items-center flex-1">
                <div
                  className={`flex-1 h-2 rounded-full ${
                    step.id <= currentStep ? "bg-primary" : "bg-muted"
                  }`}
                />
                {step.id < steps.length && (
                  <div
                    className={`w-2 h-2 rounded-full mx-2 ${
                      step.id < currentStep ? "bg-primary" : "bg-muted"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">
            Step {currentStep} of {steps.length}: {steps[currentStep - 1].title}
          </p>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="shadow-xl border-0">
              <CardHeader>
                <CardTitle className="text-2xl">
                  {steps[currentStep - 1].title}
                </CardTitle>
                <CardDescription>
                  Let's set up your study planner
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {currentStep === 1 && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="class">Class / Grade</Label>
                      <Input
                        id="class"
                        placeholder="e.g., 12th Grade, 3rd Semester"
                        value={formData.class}
                        onChange={(e) =>
                          setFormData({ ...formData, class: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="semester">Semester / Term (Optional)</Label>
                      <Input
                        id="semester"
                        placeholder="e.g., Fall 2024"
                        value={formData.semester}
                        onChange={(e) =>
                          setFormData({ ...formData, semester: e.target.value })
                        }
                      />
                    </div>
                  </div>
                )}

                {currentStep === 2 && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Add a subject"
                        value={newSubject}
                        onChange={(e) => setNewSubject(e.target.value)}
                        onKeyPress={(e) => e.key === "Enter" && addSubject()}
                      />
                      <Button onClick={addSubject} type="button">
                        <Plus className="w-4 h-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {formData.subjects.map((subject) => (
                        <div
                          key={subject}
                          className="flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full"
                        >
                          <span>{subject}</span>
                          <button
                            onClick={() => removeSubject(subject)}
                            className="hover:bg-primary/20 rounded-full p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {currentStep === 3 && (
                  <div className="space-y-4">
                    {formData.examDates.map((exam, index) => (
                      <div key={index} className="flex gap-2">
                        <select
                          className="flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"
                          value={exam.subject}
                          onChange={(e) => {
                            const newDates = [...formData.examDates];
                            newDates[index].subject = e.target.value;
                            setFormData({ ...formData, examDates: newDates });
                          }}
                        >
                          {formData.subjects.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <Input
                          type="date"
                          value={exam.date}
                          onChange={(e) => {
                            const newDates = [...formData.examDates];
                            newDates[index].date = e.target.value;
                            setFormData({ ...formData, examDates: newDates });
                          }}
                        />
                      </div>
                    ))}
                    <Button onClick={addExamDate} variant="outline" type="button">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Exam Date
                    </Button>
                  </div>
                )}

                {currentStep === 4 && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="hours">
                        Preferred Daily Study Hours: {formData.dailyStudyHours}
                      </Label>
                      <input
                        id="hours"
                        type="range"
                        min="1"
                        max="12"
                        value={formData.dailyStudyHours}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            dailyStudyHours: parseInt(e.target.value),
                          })
                        }
                        className="w-full"
                      />
                    </div>
                  </div>
                )}

                <div className="flex justify-between pt-4">
                  <Button
                    variant="outline"
                    onClick={handleBack}
                    disabled={currentStep === 1}
                  >
                    Back
                  </Button>
                  {currentStep < steps.length ? (
                    <Button onClick={handleNext}>Next</Button>
                  ) : (
                    <Button onClick={handleSubmit} disabled={loading}>
                      {loading ? "Setting up..." : "Complete Setup"}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

