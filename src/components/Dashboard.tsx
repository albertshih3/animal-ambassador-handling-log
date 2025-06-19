import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  CircularProgress,
  Button,
  Stack,
  IconButton,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from 'date-fns';
import { ChevronLeft, ChevronRight, Dashboard as DashboardIcon, ExitToApp } from '@mui/icons-material';
import { useAuth } from '../auth/AuthContext';
import { useNavigate } from 'react-router-dom';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../firebaseconfig';
import { type HandlingSession, sampleUsers, sampleAnimals } from '../../firestore-schema';

const DashboardContainer = styled(Box)(() => ({
  minHeight: '100vh',
  backgroundColor: '#f5f7fa',
  padding: '16px',
  width: '100%',
  maxWidth: '100vw',
  boxSizing: 'border-box',
}));

const HeaderPaper = styled(Paper)(() => ({
  padding: '24px',
  marginBottom: '24px',
  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  color: 'white',
  borderRadius: 16,
}));

const MetricCard = styled(Card)(() => ({
  borderRadius: 16,
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
  transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
  },
}));

const CalendarDay = styled(Box)<{ isToday: boolean; hasProgram: boolean }>(({ isToday, hasProgram }) => ({
  minHeight: '60px',
  padding: '8px',
  border: '1px solid #e0e0e0',
  backgroundColor: isToday ? '#e3f2fd' : hasProgram ? '#f3e5f5' : 'white',
  cursor: hasProgram ? 'pointer' : 'default',
  '&:hover': {
    backgroundColor: hasProgram ? '#e1bee7' : isToday ? '#bbdefb' : '#f5f5f5',
  },
}));

interface AnimalMetrics {
  id: string;
  name: string;
  species: string;
  timesHandled: number;
  totalProgramTime: number; // in minutes
  socialTimeCount: number; // count of sessions with program = "Social Time" (ST)
  programTimeCount: number; // count of sessions with program != "Social Time" (ST)
  publicContacts: number;
}

interface DashboardMetrics {
  totalUses: number;
  totalTimeInProgram: number; // in minutes
  socialVsProgram: { social: number; program: number };
  publicContactByAnimal: Record<string, number>;
  handlerStats: Array<{ initials: string; fullName: string; sessionCount: number }>;
  programOccurrences: Array<{ date: Date; program: string; animal: string; handler: string }>;
  animalMetrics: AnimalMetrics[];
}

const Dashboard: React.FC = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    if (!currentUser || currentUser.isAnonymous) {
      navigate('/');
      return;
    }
    
    fetchDashboardData();
  }, [currentUser, navigate, currentMonth]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      const startOfCurrentMonth = startOfMonth(currentMonth);
      const endOfCurrentMonth = endOfMonth(currentMonth);
      
      // Query handling sessions for the current month
      const sessionsQuery = query(
        collection(db, 'handling-sessions'),
        where('date', '>=', Timestamp.fromDate(startOfCurrentMonth)),
        where('date', '<=', Timestamp.fromDate(endOfCurrentMonth)),
        orderBy('date', 'desc')
      );
      
      const sessionsSnapshot = await getDocs(sessionsQuery);
      const sessions = sessionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HandlingSession[];

      // Calculate metrics
      const totalUses = sessions.length;
      
      // Calculate total time in program (in minutes)
      const totalTimeInProgram = sessions.reduce((total, session) => {
        if (session.timeOut && session.timeIn) {
          const timeOut = session.timeOut.toDate();
          const timeIn = session.timeIn.toDate();
          const durationMs = timeOut.getTime() - timeIn.getTime();
          return total + Math.max(0, durationMs / (1000 * 60)); // Convert to minutes
        }
        return total;
      }, 0);

      // Social vs Program breakdown
      const socialVsProgram = sessions.reduce(
        (acc, session) => {
          if (session.publicContact) {
            acc.social++;
          } else {
            acc.program++;
          }
          return acc;
        },
        { social: 0, program: 0 }
      );

      // Public contact by animal
      const publicContactByAnimal: Record<string, number> = {};
      sessions.forEach(session => {
        if (session.publicContact) {
          publicContactByAnimal[session.animalId] = (publicContactByAnimal[session.animalId] || 0) + 1;
        }
      });

      // Handler statistics
      const handlerSessionCounts: Record<string, number> = {};
      sessions.forEach(session => {
        handlerSessionCounts[session.handlerInitials] = (handlerSessionCounts[session.handlerInitials] || 0) + 1;
      });

      const handlerStats = Object.entries(handlerSessionCounts).map(([initials, count]) => {
        const user = sampleUsers.find(u => u.initials === initials);
        return {
          initials,
          fullName: user?.fullName || initials,
          sessionCount: count
        };
      }).sort((a, b) => b.sessionCount - a.sessionCount);

      // Program occurrences for calendar
      const programOccurrences = sessions
        .filter(session => session.program)
        .map(session => ({
          date: session.date.toDate(),
          program: session.program || 'Unknown',
          animal: session.animalId,
          handler: session.handlerInitials
        }));

      // Calculate animal metrics for all animals (including those not used this month)
      const animalMetrics: AnimalMetrics[] = sampleAnimals.map(animal => {
        const animalSessions = sessions.filter(session => session.animalId === animal.id);
        
        const timesHandled = animalSessions.length;
        
        // Calculate total program time (duration in minutes)
        const totalProgramTime = animalSessions.reduce((total, session) => {
          if (session.timeOut && session.timeIn) {
            const timeOut = session.timeOut.toDate();
            const timeIn = session.timeIn.toDate();
            const durationMs = timeOut.getTime() - timeIn.getTime();
            return total + Math.max(0, durationMs / (1000 * 60)); // Convert to minutes
          }
          return total;
        }, 0);

        // Count sessions by program type
        const socialTimeSessions = animalSessions.filter(session => 
          session.program === "Social Time" || session.program === "ST"
        );
        const programTimeSessions = animalSessions.filter(session => 
          session.program && session.program !== "Social Time" && session.program !== "ST"
        );
        
        const socialTimeCount = socialTimeSessions.length;
        const programTimeCount = programTimeSessions.length;

        // Public contacts are based on the publicContact field
        const publicContacts = animalSessions.filter(session => session.publicContact).length;

        return {
          id: animal.id,
          name: animal.name,
          species: animal.species,
          timesHandled,
          totalProgramTime,
          socialTimeCount,
          programTimeCount,
          publicContacts
        };
      }).sort((a, b) => b.timesHandled - a.timesHandled); // Sort by usage

      setMetrics({
        totalUses,
        totalTimeInProgram,
        socialVsProgram,
        publicContactByAnimal,
        handlerStats,
        programOccurrences,
        animalMetrics
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newMonth = new Date(currentMonth);
    if (direction === 'prev') {
      newMonth.setMonth(newMonth.getMonth() - 1);
    } else {
      newMonth.setMonth(newMonth.getMonth() + 1);
    }
    setCurrentMonth(newMonth);
  };

  const renderCalendar = () => {
    const startOfCurrentMonth = startOfMonth(currentMonth);
    const endOfCurrentMonth = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: startOfCurrentMonth, end: endOfCurrentMonth });
    
    const programsByDate = metrics?.programOccurrences.reduce((acc, occurrence) => {
      const dateKey = format(occurrence.date, 'yyyy-MM-dd');
      if (!acc[dateKey]) acc[dateKey] = [];
      acc[dateKey].push(occurrence);
      return acc;
    }, {} as Record<string, typeof metrics.programOccurrences>) || {};

    return (
      <Box>
        <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>
            Program Schedule - {format(currentMonth, 'MMMM yyyy')}
          </Typography>
          <Stack direction="row" spacing={1}>
            <IconButton onClick={() => navigateMonth('prev')} size="small">
              <ChevronLeft />
            </IconButton>
            <IconButton onClick={() => navigateMonth('next')} size="small">
              <ChevronRight />
            </IconButton>
          </Stack>
        </Stack>
        
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <Box key={day}>
              <Typography variant="body2" align="center" sx={{ p: 1, fontWeight: 600 }}>
                {day}
              </Typography>
            </Box>
          ))}
          
          {/* Add empty cells for days before the month starts */}
          {Array.from({ length: startOfCurrentMonth.getDay() }).map((_, index) => (
            <Box key={`empty-${index}`}>
              <CalendarDay isToday={false} hasProgram={false} />
            </Box>
          ))}
          
          {days.map(day => {
            const dateKey = format(day, 'yyyy-MM-dd');
            const dayPrograms = programsByDate[dateKey] || [];
            const isTodayFlag = isToday(day);
            
            return (
              <Box key={dateKey}>
                <CalendarDay isToday={isTodayFlag} hasProgram={dayPrograms.length > 0}>
                  <Typography variant="body2" sx={{ fontWeight: isTodayFlag ? 600 : 400 }}>
                    {format(day, 'd')}
                  </Typography>
                  {dayPrograms.slice(0, 2).map((program, index) => (
                    <Chip
                      key={index}
                      label={`${program.program} - ${program.animal}`}
                      size="small"
                      sx={{ 
                        fontSize: '0.7rem', 
                        height: 20, 
                        mt: 0.5,
                        display: 'block',
                        maxWidth: '100%'
                      }}
                    />
                  ))}
                  {dayPrograms.length > 2 && (
                    <Typography variant="caption" color="text.secondary">
                      +{dayPrograms.length - 2} more
                    </Typography>
                  )}
                </CalendarDay>
              </Box>
            );
          })}
        </Box>
      </Box>
    );
  };

  if (loading) {
    return (
      <DashboardContainer>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress size={60} />
        </Box>
      </DashboardContainer>
    );
  }

  return (
    <DashboardContainer>
      <HeaderPaper>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Box>
            <Stack direction="row" alignItems="center" spacing={2}>
              <DashboardIcon sx={{ fontSize: 40 }} />
              <Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mb: 1 }}>
                  Dashboard
                </Typography>
                <Typography variant="subtitle1" sx={{ opacity: 0.9 }}>
                  Animal Ambassador Handling Analytics
                </Typography>
              </Box>
            </Stack>
          </Box>
          <Button
            variant="outlined"
            startIcon={<ExitToApp />}
            onClick={handleLogout}
            sx={{ 
              borderColor: 'white', 
              color: 'white',
              '&:hover': {
                borderColor: 'rgba(255,255,255,0.8)',
                backgroundColor: 'rgba(255,255,255,0.1)'
              }
            }}
          >
            Sign Out
          </Button>
        </Stack>
      </HeaderPaper>

      {metrics && (
        <>
          {/* Key Metrics */}
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1fr 1fr' },
            gap: 3, 
            mb: 4 
          }}>
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Total Uses
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#667eea' }}>
                  {metrics.totalUses}
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Time in Program
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#764ba2' }}>
                  {Math.round(metrics.totalTimeInProgram)}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  minutes
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Social Contact
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#4caf50' }}>
                  {metrics.socialVsProgram.social}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  vs {metrics.socialVsProgram.program} program
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Active Handlers
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#ff9800' }}>
                  {metrics.handlerStats.length}
                </Typography>
              </CardContent>
            </MetricCard>
          </Box>

          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {/* Handler Statistics */}
            <Box sx={{ flex: '1 1 500px', minWidth: '500px' }}>
              <MetricCard>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    Handler Activity
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Handler</TableCell>
                          <TableCell>Initials</TableCell>
                          <TableCell align="right">Sessions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {metrics.handlerStats.slice(0, 10).map((handler) => (
                          <TableRow key={handler.initials}>
                            <TableCell>{handler.fullName}</TableCell>
                            <TableCell>
                              <Chip label={handler.initials} size="small" />
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {handler.sessionCount}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </MetricCard>
            </Box>

            {/* Public Contact by Animal */}
            <Box sx={{ flex: '1 1 500px', minWidth: '500px' }}>
              <MetricCard>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    Public Contact by Animal
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Animal ID</TableCell>
                          <TableCell align="right">Public Contacts</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {Object.entries(metrics.publicContactByAnimal)
                          .sort(([,a], [,b]) => b - a)
                          .slice(0, 10)
                          .map(([animalId, count]) => (
                          <TableRow key={animalId}>
                            <TableCell>
                              <Chip label={animalId} size="small" color="primary" />
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {count}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </MetricCard>
            </Box>

            {/* Detailed Animal View */}
            <Box sx={{ flex: '1 1 100%', minWidth: '100%' }}>
              <MetricCard>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    Detailed Animal Metrics - {format(currentMonth, 'MMMM yyyy')}
                  </Typography>
                  <TableContainer sx={{ maxHeight: 600 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell>Animal</TableCell>
                          <TableCell>Species</TableCell>
                          <TableCell align="right">Times Handled</TableCell>
                          <TableCell align="right">Total Time (min)</TableCell>
                          <TableCell align="right">Social Sessions</TableCell>
                          <TableCell align="right">Program Sessions</TableCell>
                          <TableCell align="right">Public Contacts</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {metrics.animalMetrics.map((animal) => (
                          <TableRow 
                            key={animal.id}
                            sx={{ 
                              '&:hover': { backgroundColor: 'rgba(0, 0, 0, 0.04)' },
                              backgroundColor: animal.timesHandled === 0 ? 'rgba(255, 193, 7, 0.1)' : 'inherit'
                            }}
                          >
                            <TableCell>
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {animal.name}
                              </Typography>
                            </TableCell>
                            <TableCell>
                              <Chip 
                                label={animal.species} 
                                size="small" 
                                variant="outlined"
                                sx={{ maxWidth: 150 }}
                              />
                            </TableCell>
                            <TableCell align="right">
                              <Typography 
                                variant="body2" 
                                sx={{ 
                                  fontWeight: 600,
                                  color: animal.timesHandled === 0 ? '#ff9800' : 'inherit'
                                }}
                              >
                                {animal.timesHandled}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2">
                                {Math.round(animal.totalProgramTime)}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ color: '#4caf50' }}>
                                {animal.socialTimeCount}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ color: '#2196f3' }}>
                                {animal.programTimeCount}
                              </Typography>
                            </TableCell>
                            <TableCell align="right">
                              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                {animal.publicContacts}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  {metrics.animalMetrics.filter(a => a.timesHandled === 0).length > 0 && (
                    <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                      ⚠️ Animals highlighted in yellow have not been handled this month
                    </Typography>
                  )}
                </CardContent>
              </MetricCard>
            </Box>

            {/* Calendar View */}
            <Box sx={{ width: '100%', mt: 3 }}>
              <MetricCard>
                <CardContent>
                  {renderCalendar()}
                </CardContent>
              </MetricCard>
            </Box>
          </Box>
        </>
      )}
    </DashboardContainer>
  );
};

export default Dashboard;