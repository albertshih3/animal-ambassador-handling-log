import { useState, useEffect } from 'react';
import {
  Box,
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
  Stack,
  IconButton,
} from '@mui/material';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { styled } from '@mui/material/styles';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isToday } from 'date-fns';
import { ChevronLeft, ChevronRight } from '@mui/icons-material';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  orderBy,
  Timestamp 
} from 'firebase/firestore';
import { db } from '../firebaseconfig';
import { type HandlingSession, type Animal, sampleUsers } from '../../firestore-schema';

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

const MonthlyDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [animals, setAnimals] = useState<Animal[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, [currentMonth]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      const startOfCurrentMonth = startOfMonth(currentMonth);
      const endOfCurrentMonth = endOfMonth(currentMonth);
      
      // Fetch animals from Firestore
      const animalsQuery = query(collection(db, 'animals'));
      const animalsSnapshot = await getDocs(animalsQuery);
      const animalsData = animalsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Animal[];
      setAnimals(animalsData);
      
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
      // Fixed: Check if both timeIn and timeOut exist and are valid
      const totalTimeInProgram = sessions.reduce((total, session) => {
        if (session.timeIn && session.timeOut) {
          try {
            const timeIn = session.timeIn.toDate();
            const timeOut = session.timeOut.toDate();
            const durationMs = timeOut.getTime() - timeIn.getTime();
            if (durationMs > 0) {
              return total + (durationMs / (1000 * 60)); // Convert to minutes
            }
          } catch (error) {
            console.warn('Error calculating time for session:', session.id, error);
          }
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
      const animalMetrics: AnimalMetrics[] = animalsData.map(animal => {
        const animalSessions = sessions.filter(session => session.animalId === animal.id);
        
        const timesHandled = animalSessions.length;
        
        // Calculate total program time (duration in minutes) - Fixed calculation
        const totalProgramTime = animalSessions.reduce((total, session) => {
          if (session.timeIn && session.timeOut) {
            try {
              const timeIn = session.timeIn.toDate();
              const timeOut = session.timeOut.toDate();
              const durationMs = timeOut.getTime() - timeIn.getTime();
              if (durationMs > 0) {
                return total + (durationMs / (1000 * 60)); // Convert to minutes
              }
            } catch (error) {
              console.warn('Error calculating time for animal session:', session.id, error);
            }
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
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 0, width: '100vw', boxSizing: 'border-box' }}>
      {metrics && (
        <>
          {/* Month Navigation */}
          <Stack direction="row" alignItems="center" justifyContent="center" mb={3}>
            <IconButton onClick={() => navigateMonth('prev')}>
              <ChevronLeft />
            </IconButton>
            <Typography variant="h5" sx={{ mx: 3, fontWeight: 600 }}>
              {format(currentMonth, 'MMMM yyyy')}
            </Typography>
            <IconButton onClick={() => navigateMonth('next')}>
              <ChevronRight />
            </IconButton>
          </Stack>

          {/* Key Metrics */}
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: '1fr 1fr 1fr 1fr' },
            gap: 3, 
            mb: 4,
            px: 3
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

          {/* Charts Section */}
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
            gap: 3, 
            mb: 4,
            px: 3
          }}>
            {/* Social vs Program Pie Chart */}
            <MetricCard>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Session Types Distribution
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: 'Public Contact', value: metrics.socialVsProgram.social, color: '#4caf50' },
                        { name: 'Program', value: metrics.socialVsProgram.program, color: '#2196f3' }
                      ]}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value, percent }) => `${name}: ${value} (${(percent * 100).toFixed(0)}%)`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      <Cell fill="#4caf50" />
                      <Cell fill="#2196f3" />
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </MetricCard>

            {/* Top Handlers Bar Chart */}
            <MetricCard>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Top Handler Activity
                </Typography>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart
                    data={metrics.handlerStats.slice(0, 8).map(handler => ({
                      initials: handler.initials,
                      sessions: handler.sessionCount
                    }))}
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="initials" />
                    <YAxis />
                    <Tooltip 
                      formatter={(value) => [value, 'Sessions']}
                      labelFormatter={(label) => `Handler: ${label}`}
                    />
                    <Bar dataKey="sessions" fill="#667eea" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </MetricCard>
          </Box>

          {/* Top Animals Chart */}
          <Box sx={{ px: 3, mb: 4 }}>
            <MetricCard>
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                  Most Active Animals This Month
                </Typography>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart
                    data={metrics.animalMetrics
                      .filter(animal => animal.timesHandled > 0)
                      .slice(0, 10)
                      .map(animal => ({
                        name: animal.name,
                        sessions: animal.timesHandled,
                        totalTime: Math.round(animal.totalProgramTime),
                        publicContacts: animal.publicContacts
                      }))
                    }
                    margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45}
                      textAnchor="end"
                      height={100}
                    />
                    <YAxis />
                    <Tooltip 
                      formatter={(value, name) => {
                        const labels = {
                          sessions: 'Sessions',
                          totalTime: 'Total Time (min)',
                          publicContacts: 'Public Contacts'
                        };
                        return [value, labels[name as keyof typeof labels] || name];
                      }}
                    />
                    <Legend />
                    <Bar dataKey="sessions" fill="#667eea" name="Sessions" />
                    <Bar dataKey="totalTime" fill="#764ba2" name="Total Time (min)" />
                    <Bar dataKey="publicContacts" fill="#4caf50" name="Public Contacts" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </MetricCard>
          </Box>

          <Box sx={{ display: 'grid', gap: 3, width: '100%', px: 3 }}>
            {/* Handler Statistics and Public Contact - Side by Side */}
            <Box sx={{ 
              display: 'grid', 
              gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
              gap: 3,
              width: '100%',
              px: 3
            }}>
              <MetricCard sx={{ width: '100%' }}>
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

              <MetricCard sx={{ width: '100%' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
                    Public Contact by Animal
                  </Typography>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Animal</TableCell>
                          <TableCell align="right">Public Contacts</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {Object.entries(metrics.publicContactByAnimal)
                          .sort(([,a], [,b]) => b - a)
                          .slice(0, 10)
                          .map(([animalId, count]) => {
                            const animal = animals.find(a => a.id === animalId);
                            const displayName = animal ? `${animal.name} (${animal.species})` : animalId;
                            return (
                              <TableRow key={animalId}>
                                <TableCell>
                                  <Typography variant="body2" fontWeight="medium">
                                    {displayName}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    {count}
                                  </Typography>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </MetricCard>
            </Box>

            {/* Detailed Animal View - Full Width */}
            <MetricCard sx={{ width: '100%', mx: 0 }}>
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

            {/* Calendar View - Full Width */}
            <MetricCard sx={{ width: '100%', mx: 0 }}>
              <CardContent>
                {renderCalendar()}
              </CardContent>
            </MetricCard>
          </Box>
        </>
      )}
    </Box>
  );
};

export default MonthlyDashboard;