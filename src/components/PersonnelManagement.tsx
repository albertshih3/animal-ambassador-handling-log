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
  Alert,
  Autocomplete,
  TextField,
  Paper
} from '@mui/material';
import { styled } from '@mui/material/styles';
import { 
  collection, 
  query, 
  getDocs,
 
} from 'firebase/firestore';
import { db } from '../firebaseconfig';
import { type HandlingSession, sampleUsers, sampleAnimals } from '../../firestore-schema';

const MetricCard = styled(Card)(() => ({
  borderRadius: 16,
  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
  transition: 'transform 0.2s ease-in-out, box-shadow 0.2s ease-in-out',
  '&:hover': {
    transform: 'translateY(-2px)',
    boxShadow: '0 8px 25px rgba(0,0,0,0.12)',
  },
}));

interface HandlerCertification {
  initials: string;
  fullName: string;
  animalId: string;
  animalName: string;
  lastHandledDate: Date | null;
  daysSinceLastHandled: number | null;
  isOverdue: boolean;
}

interface PersonnelMetrics {
  totalStaff: number;
  certifiedStaff: number;
  overdueStaff: number;
  handlerCertifications: HandlerCertification[];
}

interface UserOption {
  label: string;
  value: string;
  initials: string;
}

const PersonnelManagement: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState<PersonnelMetrics | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(null);

  const userOptions: UserOption[] = sampleUsers.map(user => ({
    label: `${user.fullName} (${user.initials})`,
    value: user.id,
    initials: user.initials
  }));

  useEffect(() => {
    if (selectedUser) {
      fetchPersonnelData(selectedUser.initials);
    } else {
      setMetrics(null);
    }
  }, [selectedUser]);

  const fetchPersonnelData = async (userInitials: string) => {
    try {
      setLoading(true);
      
      // Get all handling sessions to determine last handled dates
      const sessionsQuery = query(collection(db, 'handling-sessions'));
      const sessionsSnapshot = await getDocs(sessionsQuery);
      const sessions = sessionsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as HandlingSession[];

      const handlerCertifications: HandlerCertification[] = [];
      const selectedUserData = sampleUsers.find(user => user.initials === userInitials);
      
      if (!selectedUserData) return;
      
      // For the selected user, check each animal
      sampleAnimals.forEach(animal => {
        const handlerSessions = sessions.filter(session => 
          session.handlerInitials === userInitials && 
          session.animalId === animal.id
        );
        
        let lastHandledDate: Date | null = null;
        let daysSinceLastHandled: number | null = null;
        let isOverdue = false;
        
        if (handlerSessions.length > 0) {
          // Find the most recent session
          const mostRecentSession = handlerSessions.reduce((latest, session) => {
            const sessionDate = session.date.toDate();
            const latestDate = latest.date.toDate();
            return sessionDate > latestDate ? session : latest;
          });
          
          lastHandledDate = mostRecentSession.date.toDate();
          const now = new Date();
          daysSinceLastHandled = Math.floor((now.getTime() - lastHandledDate.getTime()) / (1000 * 60 * 60 * 24));
          
          // Consider overdue if more than 180 days (6 months)
          isOverdue = daysSinceLastHandled > 180;
        } else {
          // Never handled this animal
          isOverdue = true;
        }
        
        handlerCertifications.push({
          initials: selectedUserData.initials,
          fullName: selectedUserData.fullName,
          animalId: animal.id,
          animalName: animal.name,
          lastHandledDate,
          daysSinceLastHandled,
          isOverdue
        });
      });

      // Calculate summary metrics for the selected user
      const currentCertifications = handlerCertifications.filter(cert => !cert.isOverdue).length;
      const overdueCertifications = handlerCertifications.filter(cert => cert.isOverdue).length;

      setMetrics({
        totalStaff: 1, // Changed to represent total animals for this user
        certifiedStaff: currentCertifications, // Current certifications
        overdueStaff: overdueCertifications, // Overdue certifications
        handlerCertifications: handlerCertifications.sort((a, b) => 
          a.animalName.localeCompare(b.animalName)
        )
      });
    } catch (error) {
      console.error('Error fetching personnel data:', error);
    } finally {
      setLoading(false);
    }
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
      {/* User Selection */}
      <Box sx={{ px: 3, mb: 4 }}>
        <MetricCard>
          <CardContent>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              Personnel Management
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Select a staff member to view their animal handling certifications
            </Typography>
            <Autocomplete
              options={userOptions}
              value={selectedUser}
              onChange={(_event, newValue) => setSelectedUser(newValue)}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Select Staff Member"
                  placeholder="Choose a staff member to view their certifications"
                  variant="outlined"
                />
              )}
              sx={{ maxWidth: 400 }}
            />
          </CardContent>
        </MetricCard>
      </Box>

      {loading && (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
          <CircularProgress size={60} />
        </Box>
      )}

      {!selectedUser && !loading && (
        <Box sx={{ px: 3 }}>
          <Alert severity="info">
            Please select a staff member above to view their certification status
          </Alert>
        </Box>
      )}

      {metrics && selectedUser && (
        <>
          {/* Summary Cards */}
          <Box sx={{ 
            display: 'grid', 
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr 1fr' },
            gap: 3, 
            mb: 4,
            px: 3
          }}>
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Total Animals
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#667eea' }}>
                  {sampleAnimals.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  in the program
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Current Certifications
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#4caf50' }}>
                  {metrics.certifiedStaff}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  animals certified
                </Typography>
              </CardContent>
            </MetricCard>
            
            <MetricCard>
              <CardContent>
                <Typography color="text.secondary" gutterBottom variant="h6">
                  Overdue Certifications
                </Typography>
                <Typography variant="h3" sx={{ fontWeight: 700, color: '#f44336' }}>
                  {metrics.overdueStaff}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  need recertification
                </Typography>
              </CardContent>
            </MetricCard>
          </Box>

          {/* Certification Status Table */}
          <Box sx={{ px: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>
              {selectedUser.label} - Animal Certification Status
            </Typography>
            
            <Alert severity="info" sx={{ mb: 2 }}>
              Certifications expire after 180 days (6 months) of no handling activity
            </Alert>
            
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Animal</TableCell>
                    <TableCell>Species</TableCell>
                    <TableCell>Last Handled</TableCell>
                    <TableCell align="right">Days Since</TableCell>
                    <TableCell>Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {metrics.handlerCertifications.map((cert) => {
                    const animal = sampleAnimals.find(a => a.id === cert.animalId);
                    return (
                      <TableRow 
                        key={`${cert.initials}-${cert.animalId}`}
                        hover
                        sx={{ 
                          backgroundColor: cert.isOverdue ? 'rgba(244, 67, 54, 0.05)' : 'inherit'
                        }}
                      >
                        <TableCell>
                          <Typography variant="body2" fontWeight="medium">
                            {cert.animalName}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {animal?.species || 'Unknown'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          {cert.lastHandledDate 
                            ? cert.lastHandledDate.toLocaleDateString()
                            : 'Never'
                          }
                        </TableCell>
                        <TableCell align="right">
                          <Typography 
                            variant="body2"
                            sx={{ 
                              color: cert.isOverdue ? '#f44336' : 'inherit',
                              fontWeight: cert.isOverdue ? 600 : 400
                            }}
                          >
                            {cert.daysSinceLastHandled ?? 'N/A'}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip 
                            label={cert.isOverdue ? 'Overdue' : 'Current'}
                            size="small"
                            color={cert.isOverdue ? 'error' : 'success'}
                            variant="outlined"
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </>
      )}
    </Box>
  );
};

export default PersonnelManagement;